import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { getBookingClock } from '../src/utils/bookingClock';

test('booking and discovery integration', { skip: !process.env.TEST_DATABASE_URL }, async (t) => {
  // Use an explicitly supplied test database. The normal DATABASE_URL is never used.
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { prisma } = await import('../src/config/db');
  t.after(() => prisma.$disconnect());
  const { createBooking, cancelBooking } = await import('../src/services/booking.service');
  const { expirePendingBookings } = await import('../src/services/bookingExpiration.service');
  const { createRazorpayOrder, payForBooking } = await import('../src/services/payment.service');
  const { updateTurf } = await import('../src/services/turf.service');
  const { getTurfs } = await import('../src/services/turfDiscovery.service');
  const token = randomUUID();
  const fixture = await prisma.$transaction(async (tx) => {
    const owner = await tx.user.create({ data: { name: 'Test owner', email: `owner-${token}@example.invalid`, passwordHash: 'test', role: 'TURF_OWNER' } });
    const player = await tx.user.create({ data: { name: 'Test player', email: `player-${token}@example.invalid`, passwordHash: 'test' } });
    const sport = await tx.sport.create({ data: { name: `Test ${token}`, slug: `test-${token}` } });
    const turf = await tx.turf.create({ data: {
      ownerId: owner.id, name: `Test ${token}`, city: 'Test city', address: 'Test address', status: 'APPROVED',
      turfSports: { create: { sportId: sport.id } },
    } });
    const date = new Date(`${getBookingClock().date}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 2);
    const slot = await tx.timeSlot.create({ data: {
      turfId: turf.id, dayOfWeek: date.getUTCDay(), startTime: '10:00', endTime: '11:00', price: 500,
    } });
    return { owner, player, sport, turf, slot, date: date.toISOString().slice(0, 10) };
  });
  const { owner, player, sport, turf, slot, date } = fixture;
  const input = { turfId: turf.id, timeSlotId: slot.id, sportId: sport.id, bookingDate: date };
  try {
    await t.test('only one simultaneous reservation succeeds', async () => {
      const results = await Promise.allSettled([createBooking(player.id, input), createBooking(player.id, input)]);
      assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
      assert.equal(await prisma.booking.count({ where: { timeSlotId: slot.id, status: 'PENDING' } }), 1);
    });
    await t.test('expired holds release the slot', async () => {
      const pending = await prisma.booking.findFirstOrThrow({ where: { timeSlotId: slot.id, status: 'PENDING' } });
      await prisma.booking.update({ where: { id: pending.id }, data: { createdAt: new Date(Date.now() - 20 * 60_000) } });
      await expirePendingBookings({ id: pending.id });
      const replacement = await createBooking(player.id, input);
      assert.notEqual(replacement.id, pending.id);
    });
    await t.test('failed turf updates preserve existing sports', async () => {
      await assert.rejects(updateTurf(turf.id, owner.id, 'TURF_OWNER', { sportIds: [-1] }));
      assert.ok(await prisma.turfSport.findUnique({ where: { turfId_sportId: { turfId: turf.id, sportId: sport.id } } }));
    });
    await t.test('discovery filters and paginates in the database', async () => {
      const result = await getTurfs({ search: token, sportId: sport.id, minPrice: 499, maxPrice: 501, page: 1, limit: 1 });
      assert.equal(result.total, 1);
      assert.equal(result.turfs[0].id, turf.id);
      assert.equal(result.turfs[0].startingPrice, 500);
      assert.equal((await getTurfs({ search: token, minPrice: 501, page: 1, limit: 1 })).total, 0);
    });
    await t.test('cancellation and payment cannot leave conflicting booking states', async () => {
      const pending = await prisma.booking.findFirstOrThrow({ where: { timeSlotId: slot.id, status: 'PENDING' } });
      await Promise.allSettled([payForBooking(pending.id, player.id), cancelBooking(pending.id, player.id, 'USER')]);
      const current = await prisma.booking.findUniqueOrThrow({ where: { id: pending.id }, include: { payment: true } });
      assert.ok(current.status === 'CANCELLED' || current.status === 'CONFIRMED');
      if (current.status === 'CANCELLED') assert.equal(current.activeKey, null);
      if (current.status === 'CONFIRMED') assert.equal(current.payment?.status, 'SUCCESS');
    });
    await t.test('a cancelled booking cannot create a payment order', async () => {
      const cancelled = await prisma.booking.findFirstOrThrow({ where: { timeSlotId: slot.id, status: 'CANCELLED' } });
      await assert.rejects(createRazorpayOrder(cancelled.id, player.id));
    });
  } finally {
    const bookings = await prisma.booking.findMany({ where: { turfId: turf.id }, select: { id: true } });
    const ids = bookings.map((b) => b.id);
    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { bookingId: { in: ids } } }),
      prisma.booking.deleteMany({ where: { turfId: turf.id } }),
      prisma.notification.deleteMany({ where: { userId: { in: [owner.id, player.id] } } }),
      prisma.turf.delete({ where: { id: turf.id } }),
      prisma.sport.delete({ where: { id: sport.id } }),
      prisma.user.deleteMany({ where: { id: { in: [owner.id, player.id] } } }),
    ]);
  }
});
