import { prisma } from '../config/db';

// Pending reservations hold a slot for fifteen minutes from creation.
export const BOOKING_HOLD_MINUTES = 15;
const holdDurationMs = BOOKING_HOLD_MINUTES * 60 * 1000;

export function pendingHoldCutoff() {
  return new Date(Date.now() - holdDurationMs);
}

export async function expirePendingBookings(scope: {
  id?: number;
  turfId?: number;
  timeSlotId?: number;
} = {}) {
  return prisma.booking.updateMany({
    where: {
      ...scope,
      status: 'PENDING',
      createdAt: { lte: pendingHoldCutoff() },
    },
    data: { status: 'CANCELLED', activeKey: null },
  });
}

export function startBookingExpirationWorker() {
  const run = () => {
    void expirePendingBookings().catch((error) => {
      console.error('[booking expiration] cleanup failed', error);
    });
  };
  run();
  const timer = setInterval(run, 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
