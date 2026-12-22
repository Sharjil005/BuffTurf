// Turf schedules currently use Indian Standard Time across the platform.
export const BOOKING_TIME_ZONE = 'Asia/Kolkata';

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: BOOKING_TIME_ZONE,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function getBookingClock(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

export function hasSlotStarted(date: string, startTime: string, now = new Date()) {
  const current = getBookingClock(now);
  return date < current.date || (date === current.date && startTime <= current.time);
}

export function hasSlotEnded(date: string, endTime: string, now = new Date()) {
  const current = getBookingClock(now);
  return date < current.date || (date === current.date && endTime <= current.time);
}
