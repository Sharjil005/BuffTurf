import type { Prisma } from '@prisma/client';

// Serialize booking creation with changes to the same recurring slot.
export async function lockTimeSlot(tx: Prisma.TransactionClient, slotId: number) {
  await tx.$queryRaw`SELECT id FROM time_slots WHERE id = ${slotId} FOR UPDATE`;
}
