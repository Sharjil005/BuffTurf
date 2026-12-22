import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import type { CreateBookingInput } from '../validators/booking.validator';
import { notify } from './notification.service';
import { expirePendingBookings } from './bookingExpiration.service';
import { lockTimeSlot } from './timeSlotLock';
import { hasSlotStarted } from '../utils/bookingClock';

export async function createBooking(userId: number, input: CreateBookingInput) {
  const { turfId, timeSlotId, sportId, bookingDate } = input;

  // Fetch turf and sport information together.
  const [turf, turfSport] = await Promise.all([
    prisma.turf.findUnique({
      where: { id: turfId },
      select: { id: true, ownerId: true, name: true, status: true },
    }),
    prisma.turfSport.findUnique({
      where: { turfId_sportId: { turfId, sportId } },
      select: { sportId: true },
    }),
  ]);

  // B2: Ensure only APPROVED turfs can be booked
  if (!turf) {
    throw new ApiError(404, 'Turf not found');
  }
  if (turf.status !== 'APPROVED') {
    throw new ApiError(400, 'This turf is not currently accepting bookings');
  }

  if (!turfSport) {
    throw new ApiError(400, 'This sport is not supported by the selected turf');
  }

  const dateObj = new Date(`${bookingDate}T00:00:00Z`);
  if (isNaN(dateObj.getTime())) {
    throw new ApiError(400, 'Invalid booking date');
  }

  // Release expired holds immediately, even between worker runs.
  await expirePendingBookings({ timeSlotId });

  const activeKey = `${timeSlotId}#${bookingDate}`;

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await lockTimeSlot(tx, timeSlotId);
      const slot = await tx.timeSlot.findUnique({ where: { id: timeSlotId } });
      if (!slot || slot.turfId !== turfId) throw new ApiError(404, 'Time slot not found for this turf');
      if (!slot.isActive) throw new ApiError(400, 'This slot is not currently available');
      if (dateObj.getUTCDay() !== slot.dayOfWeek) {
        throw new ApiError(400, "Selected date does not fall on this slot's day of the week");
      }
      if (hasSlotStarted(bookingDate, slot.startTime)) {
        throw new ApiError(400, 'This session has already started');
      }
      return tx.booking.create({
        data: {
          userId,
          turfId,
          timeSlotId,
          sportId,
          bookingDate: dateObj,
          totalPrice: slot.price,
          status: 'PENDING',
          activeKey,
        },
        include: {
          turf: { select: { id: true, name: true, city: true, address: true } },
          timeSlot: { select: { id: true, startTime: true, endTime: true, price: true } },
          sport: { select: { id: true, name: true } },
        },
      });
    });

    // Notify user & turf owner without blocking the response.
    notify(userId, 'BOOKING_CREATED', `Booking request submitted for ${turf.name} on ${bookingDate}.`);
    notify(
      turf.ownerId,
      'BOOKING_CREATED',
      `New booking request received for ${turf.name} on ${bookingDate}.`
    );

    return booking;
  } catch (err: any) {
    if (err.code === 'P2002') {
      throw new ApiError(409, 'This slot has already been booked for the selected date');
    }
    throw err;
  }
}

export async function getMyBookings(userId: number) {
  return prisma.booking.findMany({
    where: { userId },
    select: {
      id: true,
      turfId: true,
      timeSlotId: true,
      sportId: true,
      bookingDate: true,
      status: true,
      totalPrice: true,
      createdAt: true,
      turf: { select: { id: true, name: true, city: true, address: true } },
      timeSlot: { select: { id: true, startTime: true, endTime: true, price: true } },
      sport: { select: { id: true, name: true } },
      payment: { select: { id: true, status: true, transactionRef: true } },
    },
    orderBy: { bookingDate: 'desc' },
  });
}

export async function getBookingById(bookingId: number, userId: number, role: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      turf: { select: { id: true, name: true, city: true, address: true, images: true } },
      timeSlot: { select: { id: true, startTime: true, endTime: true, price: true } },
      sport: { select: { id: true, name: true } },
      payment: { select: { id: true, status: true, method: true, transactionRef: true, createdAt: true } },
    },
  });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.userId !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'You do not have permission to view this booking');
  }
  return booking;
}

export async function cancelBooking(bookingId: number, userId: number, role: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { turf: { select: { ownerId: true, name: true } } },
  });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.userId !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'You do not have permission to cancel this booking');
  }
  if (booking.status === 'CANCELLED') {
    throw new ApiError(400, 'This booking is already cancelled');
  }
  if (booking.status === 'COMPLETED') {
    throw new ApiError(400, 'Cannot cancel a completed booking');
  }
  // L1 — KNOWN LIMITATION (design decision, not a bug):
  // A CONFIRMED (paid) booking can be cancelled here. The payment record stays at
  // SUCCESS but the booking moves to CANCELLED and activeKey is nulled (freeing the slot).
  // No refund logic exists because this is a mock payment system. In production,
  // either (a) only admins should be able to cancel paid bookings, or (b) a refund
  // flow must be triggered before setting the booking to CANCELLED.

  const cancelled = await prisma.booking.updateMany({
    where: { id: bookingId, status: booking.status },
    data: { status: 'CANCELLED', activeKey: null },
  });
  if (cancelled.count !== 1) throw new ApiError(409, 'Booking status has changed. Please refresh and try again.');
  const updatedBooking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });

  // Notify user & owner without blocking the response.
  notify(
    booking.userId,
    'BOOKING_CANCELLED',
    `Booking #${bookingId} for ${booking.turf.name} has been cancelled.`
  );
  notify(
    booking.turf.ownerId,
    'BOOKING_CANCELLED',
    `Booking #${bookingId} for ${booking.turf.name} was cancelled.`
  );

  return updatedBooking;
}
