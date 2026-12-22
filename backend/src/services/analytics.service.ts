import { prisma } from '../config/db';
import { getBookingClock } from '../utils/bookingClock';

export async function getOwnerAnalytics(ownerId: number) {
  const turfs = await prisma.turf.findMany({
    where: { ownerId },
    select: { id: true, name: true },
  });
  const turfIds = turfs.map((t) => t.id);

  if (turfIds.length === 0) {
    return {
      totalTurfs: 0,
      totalBookings: 0,
      totalRevenue: 0,
      occupancyRate: 0,
      monthlyRevenue: [],
      peakHours: [],
      sportDistribution: [],
    };
  }

  const today = new Date(`${getBookingClock().date}T00:00:00Z`);
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalBookings,
    slotCountsByDay,
    recentBookingsCount,
    revenueAggregate,
    payments,
    slotGroups,
    sportGroups,
  ] = await Promise.all([
    prisma.booking.count({ where: { turfId: { in: turfIds }, status: { in: ['CONFIRMED', 'COMPLETED'] } } }),
    prisma.timeSlot.groupBy({
      by: ['dayOfWeek'], where: { turfId: { in: turfIds }, isActive: true }, _count: { id: true },
    }),
    prisma.booking.count({
      where: {
        turfId: { in: turfIds },
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        bookingDate: { gte: thirtyDaysAgo, lt: tomorrow },
      },
    }),
    prisma.payment.aggregate({
      where: { booking: { turfId: { in: turfIds } }, status: 'SUCCESS' },
      _sum: { amount: true },
    }),
    prisma.payment.findMany({
      where: {
        booking: { turfId: { in: turfIds } },
        status: 'SUCCESS',
        createdAt: { gte: sixMonthsAgo },
      },
      select: { amount: true, createdAt: true },
    }),
    prisma.booking.groupBy({
      by: ['timeSlotId'],
      where: { turfId: { in: turfIds }, status: { in: ['CONFIRMED', 'COMPLETED'] } },
      _count: { timeSlotId: true },
    }),
    prisma.booking.groupBy({
      by: ['sportId'],
      where: { turfId: { in: turfIds }, status: { in: ['CONFIRMED', 'COMPLETED'] } },
      _count: { sportId: true },
    }),
  ]);

  const totalRevenue = Number(revenueAggregate._sum.amount ?? 0);

  // Count each weekly slot only on the days it occurs in the 30-day window.
  let maxPossibleBookings = 0;
  for (let day = new Date(thirtyDaysAgo); day < tomorrow; day.setUTCDate(day.getUTCDate() + 1)) {
    maxPossibleBookings += slotCountsByDay.find((group) => group.dayOfWeek === day.getUTCDay())?._count.id ?? 0;
  }
  const occupancyRate = maxPossibleBookings > 0 ? Math.round((recentBookingsCount / maxPossibleBookings) * 100) : 0;

  // Monthly Revenue breakdown (Last 6 months)
  const monthlyMap = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const monthKey = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    monthlyMap.set(monthKey, 0);
  }

  payments.forEach((p) => {
    const monthKey = new Date(p.createdAt).toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + Number(p.amount));
    }
  });

  const monthlyRevenue = Array.from(monthlyMap.entries()).map(([month, revenue]) => ({ month, revenue }));

  const [slotRows, sportRows] = await Promise.all([
    prisma.timeSlot.findMany({
      where: { id: { in: slotGroups.map((g) => g.timeSlotId) } },
      select: { id: true, startTime: true },
    }),
    prisma.sport.findMany({
      where: { id: { in: sportGroups.map((g) => g.sportId) } },
      select: { id: true, name: true },
    }),
  ]);

  // Peak Slot Hours
  const slotTimeById = new Map(slotRows.map((s) => [s.id, s.startTime]));
  const hourMap = new Map<string, number>();
  slotGroups.forEach((g) => {
    const time = slotTimeById.get(g.timeSlotId);
    if (time) hourMap.set(time, (hourMap.get(time) || 0) + g._count.timeSlotId);
  });
  const peakHours = Array.from(hourMap.entries())
    .map(([time, count]) => ({ time, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Sport distribution
  const sportNameById = new Map(sportRows.map((s) => [s.id, s.name]));
  const sportMap = new Map<string, number>();
  sportGroups.forEach((g) => {
    const name = sportNameById.get(g.sportId);
    if (name) sportMap.set(name, (sportMap.get(name) || 0) + g._count.sportId);
  });
  const sportDistribution = Array.from(sportMap.entries())
    .map(([sport, count]) => ({ sport, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalTurfs: turfs.length,
    totalBookings,
    totalRevenue,
    occupancyRate,
    monthlyRevenue,
    peakHours,
    sportDistribution,
  };
}

export async function getAdminAnalytics() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [totalUsers, totalTurfs, totalBookings, revenueAggregate, payments, topTurfsRaw] =
    await Promise.all([
      prisma.user.count(),
      prisma.turf.count(),
    prisma.booking.count({ where: { status: { in: ['CONFIRMED', 'COMPLETED'] } } }),
      prisma.payment.aggregate({ where: { status: 'SUCCESS' }, _sum: { amount: true } }),
      prisma.payment.findMany({
        where: { status: 'SUCCESS', createdAt: { gte: sixMonthsAgo } },
        select: { amount: true, createdAt: true },
      }),
      prisma.turf.findMany({
        take: 5,
        select: {
          id: true,
          name: true,
          city: true,
          _count: { select: { bookings: true } },
        },
        orderBy: { bookings: { _count: 'desc' } },
      }),
    ]);

  const totalRevenue = Number(revenueAggregate._sum.amount ?? 0);

  // Monthly Revenue breakdown (Last 6 months)
  const monthlyMap = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const monthKey = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    monthlyMap.set(monthKey, 0);
  }

  payments.forEach((p) => {
    const monthKey = new Date(p.createdAt).toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + Number(p.amount));
    }
  });

  const monthlyRevenue = Array.from(monthlyMap.entries()).map(([month, revenue]) => ({ month, revenue }));

  const topTurfs = topTurfsRaw.map((t) => ({
    id: t.id,
    name: t.name,
    city: t.city,
    bookingsCount: t._count.bookings,
  }));

  return {
    totalUsers,
    totalTurfs,
    totalBookings,
    totalRevenue,
    monthlyRevenue,
    topTurfs,
  };
}

// L3: CSV export accepts optional date range and enforces a 10,000 row hard cap.
export async function exportBookingsCSV(
  userId: number,
  role: string,
  startDate?: string,
  endDate?: string
): Promise<string> {
  const CSV_ROW_CAP = 10_000;

  let whereClause: any = {};

  if (role === 'TURF_OWNER') {
    const turfs = await prisma.turf.findMany({ where: { ownerId: userId }, select: { id: true } });
    const turfIds = turfs.map((t) => t.id);
    whereClause = { turfId: { in: turfIds } };
  } else if (role !== 'ADMIN') {
    whereClause = { userId };
  }

  // Optional date range filter on bookingDate
  if (startDate || endDate) {
    whereClause.bookingDate = {};
    if (startDate) whereClause.bookingDate.gte = new Date(`${startDate}T00:00:00Z`);
    if (endDate) whereClause.bookingDate.lte = new Date(`${endDate}T23:59:59Z`);
  }

  const bookings = await prisma.booking.findMany({
    where: whereClause,
    include: {
      user: { select: { name: true, email: true } },
      turf: { select: { name: true } },
      sport: { select: { name: true } },
      timeSlot: { select: { startTime: true, endTime: true } },
      payment: { select: { status: true, amount: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: CSV_ROW_CAP, // Hard cap — prevents memory exhaustion on large datasets
  });

  const headers = ['Booking ID', 'User Name', 'User Email', 'Turf Name', 'Sport', 'Booking Date', 'Time Slot', 'Price (INR)', 'Status', 'Payment Status'];

  const rows = bookings.map((b) => [
    b.id,
    `"${b.user.name.replace(/"/g, '""')}"`,
    `"${b.user.email.replace(/"/g, '""')}"`,
    `"${b.turf.name.replace(/"/g, '""')}"`,
    `"${b.sport.name.replace(/"/g, '""')}"`,
    new Date(b.bookingDate).toISOString().split('T')[0],
    `"${b.timeSlot ? `${b.timeSlot.startTime} - ${b.timeSlot.endTime}` : 'N/A'}"`,
    Number(b.totalPrice),
    b.status,
    b.payment ? b.payment.status : 'UNPAID',
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
