import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { notify } from './notification.service';
import { getBookingClock, hasSlotEnded } from '../utils/bookingClock';

export async function getDashboardStats(ownerId: number) {
  const turfs = await prisma.turf.findMany({ where: { ownerId }, select: { id: true } });
  const turfIds = turfs.map((t) => t.id);

  if (turfIds.length === 0) {
    return { totalBookings: 0, pendingBookings: 0, todayBookings: 0, totalRevenue: 0, popularSports: [], recentBookings: [] };
  }

  const today = new Date(`${getBookingClock().date}T00:00:00Z`);

  const [totalBookings, pendingBookings, todayBookings, revenue, sportGroups, recentBookings] = await Promise.all([
    prisma.booking.count({ where: { turfId: { in: turfIds }, status: { in: ['CONFIRMED', 'COMPLETED'] } } }),
    prisma.booking.count({ where: { turfId: { in: turfIds }, status: 'PENDING' } }),
    prisma.booking.count({
      where: {
        turfId: { in: turfIds },
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        bookingDate: today,
      },
    }),
    prisma.payment.aggregate({
      where: { booking: { turfId: { in: turfIds } }, status: 'SUCCESS' },
      _sum: { amount: true },
    }),
    prisma.booking.groupBy({
      by: ['sportId'],
      where: { turfId: { in: turfIds }, status: { in: ['CONFIRMED', 'COMPLETED'] } },
      _count: { sportId: true },
    }),
    prisma.booking.findMany({
      where: { turfId: { in: turfIds } },
      select: {
        id: true,
        bookingDate: true,
        status: true,
        totalPrice: true,
        turf: { select: { name: true } },
        sport: { select: { name: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ]);

  const totalRevenue = Number(revenue._sum.amount ?? 0);

  const sportIds = sportGroups.map((g) => g.sportId);
  const sports = await prisma.sport.findMany({
    where: { id: { in: sportIds } },
    select: { id: true, name: true },
  });
  const sportNames = new Map(sports.map((s) => [s.id, s.name]));
  const popularSports = sportGroups
    .map((g) => ({
      sport: sportNames.get(g.sportId) ?? 'Unknown',
      count: g._count.sportId,
    }))
    .sort((a, b) => b.count - a.count);

  return { totalBookings, pendingBookings, todayBookings, totalRevenue, popularSports, recentBookings };
}

export async function getOwnerBookings(ownerId: number) {
  const bookings = await prisma.booking.findMany({
    where: { turf: { ownerId } },
    select: {
      id: true,
      bookingDate: true,
      status: true,
      totalPrice: true,
      turf: { select: { id: true, name: true } },
      timeSlot: { select: { startTime: true, endTime: true } },
      sport: { select: { name: true } },
      user: { select: { id: true, name: true, email: true } },
      payment: { select: { status: true } },
    },
    orderBy: { bookingDate: 'desc' },
  });
  const now = new Date();
  return bookings.map((booking) => ({
    ...booking,
    canComplete: booking.status === 'CONFIRMED' &&
      hasSlotEnded(booking.bookingDate.toISOString().slice(0, 10), booking.timeSlot.endTime, now),
  }));
}

export async function markBookingCompleted(bookingId: number, ownerId: number) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId }, include: { turf: true, timeSlot: true },
  });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.turf.ownerId !== ownerId) {
    throw new ApiError(403, 'You do not have permission to modify this booking');
  }
  if (booking.status !== 'CONFIRMED') {
    throw new ApiError(400, 'Only confirmed bookings can be marked as completed');
  }

  if (!hasSlotEnded(booking.bookingDate.toISOString().slice(0, 10), booking.timeSlot.endTime)) {
    throw new ApiError(400, 'This session has not ended yet');
  }

  const updatedBooking = await prisma.booking.updateMany({
    where: { id: bookingId, status: 'CONFIRMED' }, data: { status: 'COMPLETED' },
  });
  if (updatedBooking.count !== 1) throw new ApiError(409, 'Booking status has changed');

  notify(
    booking.userId,
    'BOOKING_COMPLETED',
    `Your session at ${booking.turf.name} is completed! Please leave a review.`
  );

  return prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
}
