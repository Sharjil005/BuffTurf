import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { RazorpayMockProvider } from './providers/RazorpayMockProvider';
import { notify } from './notification.service';
import { expirePendingBookings, pendingHoldCutoff } from './bookingExpiration.service';

const razorpay = new RazorpayMockProvider();

// ─── Phase 1: Create Order ────────────────────────────────────────────────────

export async function createRazorpayOrder(bookingId: number, userId: number) {
  await expirePendingBookings({ id: bookingId });
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM bookings WHERE id = ${bookingId} FOR UPDATE`;
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    if (!booking) throw new ApiError(404, 'Booking not found');
    if (booking.userId !== userId) throw new ApiError(403, 'Forbidden');
    if (booking.status !== 'PENDING' || booking.createdAt <= pendingHoldCutoff()) {
      throw new ApiError(409, 'Booking hold has expired or is no longer pending');
    }
    if (booking.payment?.status === 'SUCCESS') throw new ApiError(409, 'This booking has already been paid for');
    const order = razorpay.createOrder(Number(booking.totalPrice), bookingId);
    await tx.payment.upsert({
      where: { bookingId },
      create: { bookingId, amount: booking.totalPrice, method: 'ONLINE_GATEWAY', status: 'PENDING', transactionRef: order.orderId },
      update: { status: 'PENDING', transactionRef: order.orderId },
    });
    return order;
  });
}

// ─── Phase 2: Verify Payment ──────────────────────────────────────────────────

export async function verifyRazorpayPayment(
  bookingId: number,
  userId: number,
  razorpay_order_id: string,
  razorpay_payment_id: string,
  razorpay_signature: string,
) {
  await expirePendingBookings({ id: bookingId });
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, turf: true },
  });

  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.userId !== userId) throw new ApiError(403, 'Forbidden');
  if (booking.status === 'CANCELLED') throw new ApiError(400, 'Cannot pay for a cancelled booking');
  if (!booking.payment) throw new ApiError(400, 'No payment order found — create an order first');
  // The order id must match the one issued for this booking.
  if (booking.payment.transactionRef !== razorpay_order_id) {
    throw new ApiError(400, 'Payment order does not match this booking');
  }

  const isValid = razorpay.verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);

  if (!isValid) {
    // Mark payment as failed but keep the order ref so the user can retry.
    await prisma.payment.updateMany({
      where: { bookingId, transactionRef: razorpay_order_id, status: 'PENDING' },
      data: { status: 'FAILED' },
    });
    throw new ApiError(400, 'Payment signature verification failed. Please try again.');
  }

  // Confirm payment and booking
  const payment = await prisma.$transaction(async (tx) => {
    const confirmed = await tx.booking.updateMany({
      where: { id: bookingId, status: 'PENDING', createdAt: { gt: pendingHoldCutoff() } },
      data: { status: 'CONFIRMED' },
    });
    if (confirmed.count !== 1) throw new ApiError(409, 'Booking hold has expired or is no longer pending');
    const updated = await tx.payment.updateMany({
      where: { bookingId, transactionRef: razorpay_order_id, status: { in: ['PENDING', 'FAILED'] } },
      data: { status: 'SUCCESS', transactionRef: razorpay_payment_id },
    });
    if (updated.count !== 1) throw new ApiError(409, 'Payment order has changed. Please retry.');
    return tx.payment.findUniqueOrThrow({ where: { bookingId } });
  });

  // Notify user and turf owner
  notify(
    userId,
    'BOOKING_CONFIRMED',
    `Payment of ₹${booking.totalPrice} successful! Booking #${bookingId} for ${booking.turf.name} is confirmed.`,
  );
  notify(
    booking.turf.ownerId,
    'BOOKING_CONFIRMED',
    `Payment confirmed for booking #${bookingId} at ${booking.turf.name}.`,
  );

  return { payment, bookingStatus: 'CONFIRMED' as const };
}

// ─── Legacy: Direct Pay (kept for backward compat) ───────────────────────────

export async function payForBooking(bookingId: number, userId: number) {
  await expirePendingBookings({ id: bookingId });
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, turf: true },
  });

  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.userId !== userId) throw new ApiError(403, 'You do not have permission to pay for this booking');
  if (booking.status === 'CANCELLED') throw new ApiError(400, 'Cannot pay for a cancelled booking');
  if (booking.status === 'COMPLETED') throw new ApiError(400, 'Cannot pay for a completed booking');
  if (booking.payment && booking.payment.status !== 'FAILED') {
    throw new ApiError(400, 'This booking has already been paid for');
  }

  const result = await razorpay.charge(Number(booking.totalPrice), { bookingId });

  const payment = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM bookings WHERE id = ${bookingId} FOR UPDATE`;
    const current = await tx.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    if (!current || current.status !== 'PENDING' || current.createdAt <= pendingHoldCutoff() ||
      (current.payment && current.payment.status !== 'FAILED')) {
      throw new ApiError(409, 'Booking hold has expired or payment has changed');
    }
    if (result.status === 'SUCCESS') {
      const confirmed = await tx.booking.updateMany({
        where: { id: bookingId, status: 'PENDING', createdAt: { gt: pendingHoldCutoff() } },
        data: { status: 'CONFIRMED' },
      });
      if (confirmed.count !== 1) throw new ApiError(409, 'Booking hold has expired or is no longer pending');
    }
    return tx.payment.upsert({
      where: { bookingId },
      create: {
        bookingId,
        amount: booking.totalPrice,
        method: 'ONLINE_GATEWAY',
        status: result.status,
        transactionRef: result.transactionRef,
      },
      update: { status: result.status, transactionRef: result.transactionRef },
    });
  });

  if (result.status === 'SUCCESS') {
    notify(
      userId,
      'BOOKING_CONFIRMED',
      `Payment of ₹${booking.totalPrice} successful! Booking #${bookingId} for ${booking.turf.name} is confirmed.`,
    );
    notify(
      booking.turf.ownerId,
      'BOOKING_CONFIRMED',
      `Payment confirmed for booking #${bookingId} at ${booking.turf.name}.`,
    );
  }

  return { payment, bookingStatus: result.status === 'SUCCESS' ? 'CONFIRMED' : booking.status };
}
