import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import type { GetTurfsQuery } from '../validators/turf.validator';

type DiscoveryRow = {
  id: number;
  startingPrice: Prisma.Decimal | null;
  avgRating: Prisma.Decimal | number;
  reviewCount: bigint | number;
};

export async function getTurfs(query: GetTurfsQuery) {
  const { search, city, sportId, minPrice, maxPrice, minRating, sortBy, page, limit } = query;
  const conditions: Prisma.Sql[] = [Prisma.sql`t.status = 'APPROVED'`];
  if (search) conditions.push(Prisma.sql`t.name LIKE ${`%${search}%`}`);
  if (city) conditions.push(Prisma.sql`t.city LIKE ${`%${city}%`}`);
  if (sportId !== undefined) conditions.push(Prisma.sql`EXISTS (
    SELECT 1 FROM turf_sports ts WHERE ts.turf_id = t.id AND ts.sport_id = ${sportId}
  )`);
  if (minPrice !== undefined) conditions.push(Prisma.sql`p.starting_price >= ${minPrice}`);
  if (maxPrice !== undefined) conditions.push(Prisma.sql`p.starting_price <= ${maxPrice}`);
  if (minRating !== undefined) conditions.push(Prisma.sql`COALESCE(r.avg_rating, 0) >= ${minRating}`);

  const from = Prisma.sql`FROM turfs t
    LEFT JOIN (SELECT turf_id, MIN(price) AS starting_price FROM time_slots
      WHERE is_active = true GROUP BY turf_id) p ON p.turf_id = t.id
    LEFT JOIN (SELECT turf_id, AVG(rating) AS avg_rating, COUNT(*) AS review_count
      FROM reviews GROUP BY turf_id) r ON r.turf_id = t.id
    WHERE ${Prisma.join(conditions, ' AND ')}`;
  const order = sortBy === 'price_asc' ? Prisma.sql`p.starting_price IS NULL, p.starting_price ASC`
    : sortBy === 'price_desc' ? Prisma.sql`p.starting_price IS NULL, p.starting_price DESC`
    : sortBy === 'rating' ? Prisma.sql`COALESCE(r.avg_rating, 0) DESC`
    : Prisma.sql`COALESCE(r.review_count, 0) DESC`;

  const [counts, pageRows] = await Promise.all([
    prisma.$queryRaw<{ total: bigint }[]>(Prisma.sql`SELECT COUNT(*) AS total ${from}`),
    prisma.$queryRaw<DiscoveryRow[]>(Prisma.sql`SELECT t.id, p.starting_price AS startingPrice,
      COALESCE(r.avg_rating, 0) AS avgRating, COALESCE(r.review_count, 0) AS reviewCount
      ${from} ORDER BY ${order}, t.id ASC LIMIT ${limit} OFFSET ${(page - 1) * limit}`),
  ]);
  const total = Number(counts[0]?.total ?? 0);
  const rows = await prisma.turf.findMany({
    where: { id: { in: pageRows.map((row) => row.id) }, status: 'APPROVED' },
    include: { images: true, turfSports: { include: { sport: true } } },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const turfs = pageRows.flatMap((row) => {
    const turf = byId.get(row.id);
    return turf ? [{ ...turf, startingPrice: row.startingPrice === null ? null : Number(row.startingPrice),
      avgRating: Number(row.avgRating), reviewCount: Number(row.reviewCount) }] : [];
  });
  return { turfs, total, page, totalPages: Math.ceil(total / limit) };
}
