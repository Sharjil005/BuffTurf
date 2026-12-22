import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { assertOwnership } from './turf.service';
import { expirePendingBookings } from './bookingExpiration.service';
import { lockTimeSlot } from './timeSlotLock';
import { hasSlotStarted } from '../utils/bookingClock';
import type { CreateTimeSlotInput, UpdateTimeSlotInput } from '../validators/timeSlot.validator';

export async function createTimeSlot(
  turfId: number,
  userId: number,
  role: string,
  input: CreateTimeSlotInput
) {
  await assertOwnership(turfId, userId, role);

  // B4: Check overlap against ALL slots (active or inactive) to protect time window invariant.
  // If we only checked isActive:true, a deactivated slot's window could be double-booked
  // and both later reactivated, breaking the non-overlapping schedule guarantee.
  const overlapping = await prisma.timeSlot.findFirst({
    where: {
      turfId,
      dayOfWeek: input.dayOfWeek,
      OR: [
        { startTime: { lt: input.endTime }, endTime: { gt: input.startTime } },
      ],
    },
  });

  if (overlapping) {
    throw new ApiError(409, 'This time slot overlaps with an existing slot on that day');
  }

  return prisma.timeSlot.create({
    data: { turfId, ...input },
  });
}

export async function getTurfSlots(turfId: number) {
  return prisma.timeSlot.findMany({
    where: { turfId },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });
}

export async function updateTimeSlot(
  turfId: number,
  slotId: number,
  userId: number,
  role: string,
  input: UpdateTimeSlotInput
) {
  await assertOwnership(turfId, userId, role);

  return prisma.$transaction(async (tx) => {
    await lockTimeSlot(tx, slotId);
    const slot = await tx.timeSlot.findUnique({ where: { id: slotId } });
    if (!slot || slot.turfId !== turfId) throw new ApiError(404, 'Time slot not found');

    const newStartTime = input.startTime ?? slot.startTime;
    const newEndTime = input.endTime ?? slot.endTime;
    if (newStartTime >= newEndTime) throw new ApiError(400, 'End time must be after start time');

    const timeChanged = newStartTime !== slot.startTime || newEndTime !== slot.endTime;
    if (timeChanged) {
      const booking = await tx.booking.findFirst({ where: { timeSlotId: slotId }, select: { id: true } });
      if (booking) {
        throw new ApiError(409, 'This slot has booking history. Keep its times unchanged.');
      }

      const overlapping = await tx.timeSlot.findFirst({
        where: {
          turfId,
          dayOfWeek: slot.dayOfWeek,
          id: { not: slotId },
          startTime: { lt: newEndTime },
          endTime: { gt: newStartTime },
        },
      });
      if (overlapping) throw new ApiError(409, 'This time slot overlaps with an existing slot on that day');
    }

    return tx.timeSlot.update({ where: { id: slotId }, data: input });
  });
}

export async function deleteTimeSlot(
  turfId: number,
  slotId: number,
  userId: number,
  role: string
) {
  await assertOwnership(turfId, userId, role);

  await prisma.$transaction(async (tx) => {
    await lockTimeSlot(tx, slotId);
    const slot = await tx.timeSlot.findUnique({ where: { id: slotId } });
    if (!slot || slot.turfId !== turfId) throw new ApiError(404, 'Time slot not found');
    const booking = await tx.booking.findFirst({ where: { timeSlotId: slotId }, select: { id: true } });
    if (booking) throw new ApiError(409, 'This slot has booking history. Block it instead of deleting it.');
    await tx.timeSlot.delete({ where: { id: slotId } });
  });
}

export async function getAvailability(turfId: number, dateStr: string) {
  const dateObj = new Date(`${dateStr}T00:00:00Z`);
  if (isNaN(dateObj.getTime())) {
    throw new ApiError(400, 'Invalid date');
  }
  const dayOfWeek = dateObj.getUTCDay();

  await expirePendingBookings({ turfId });

  // Single query: fetch the day's slots with only the bookings that hold a slot
  // (activeKey is null for cancelled bookings) instead of a second round-trip.
  const slots = await prisma.timeSlot.findMany({
    where: { turfId, dayOfWeek, isActive: true },
    orderBy: { startTime: 'asc' },
    include: {
      bookings: {
        where: { bookingDate: dateObj, activeKey: { not: null } },
        select: { id: true },
        take: 1,
      },
    },
  });

  const now = new Date();
  return slots.map(({ bookings, ...slot }) => ({
    ...slot,
    isBooked: bookings.length > 0,
    hasStarted: hasSlotStarted(dateStr, slot.startTime, now),
  }));
}
