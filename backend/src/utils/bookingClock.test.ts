import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getBookingClock, hasSlotStarted, hasSlotEnded } from './bookingClock';

test('booking calendar uses IST across UTC midnight boundaries', () => {
  assert.deepEqual(getBookingClock(new Date('2026-12-22T19:00:00Z')), {
    date: '2026-12-23', time: '00:30',
  });
});

test('sessions can be completed only once their end minute arrives', () => {
  const now = new Date('2026-12-22T12:30:00Z');
  assert.equal(hasSlotEnded('2026-12-22', '18:01', now), false);
  assert.equal(hasSlotEnded('2026-12-22', '18:00', now), true);
  assert.equal(hasSlotEnded('2026-12-21', '23:00', now), true);
  assert.equal(hasSlotEnded('2026-12-23', '06:00', now), false);
});

test('sessions become unavailable at their start minute', () => {
  const now = new Date('2026-12-22T12:30:00Z');
  assert.equal(hasSlotStarted('2026-12-22', '18:00', now), true);
  assert.equal(hasSlotStarted('2026-12-22', '17:59', now), true);
  assert.equal(hasSlotStarted('2026-12-22', '18:01', now), false);
  assert.equal(hasSlotStarted('2026-12-21', '23:00', now), true);
  assert.equal(hasSlotStarted('2026-12-23', '06:00', now), false);
});
