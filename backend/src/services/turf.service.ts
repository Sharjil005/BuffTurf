import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import type { CreateTurfInput, UpdateTurfInput, GetTurfsQuery } from '../validators/turf.validator';

const turfInclude = {
  images: true,
  turfSports: { include: { sport: true } },
  facilities: { include: { facility: true } },
};

export async function createTurf(ownerId: number, input: CreateTurfInput) {
  return prisma.turf.create({
    data: {
      ownerId,
      name: input.name,
      description: input.description,
      address: input.address,
      city: input.city,
      latitude: input.latitude,
      longitude: input.longitude,
      turfSports: { create: input.sportIds.map((sportId) => ({ sportId })) },
      facilities: { create: (input.facilityIds ?? []).map((facilityId) => ({ facilityId })) },
    },
    include: turfInclude,
  });
}

export async function getMyTurfs(ownerId: number) {
  return prisma.turf.findMany({
    where: { ownerId },
    include: turfInclude,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getTurfById(id: number) {
  const turf = await prisma.turf.findUnique({
    where: { id },
    include: { ...turfInclude, owner: { select: { id: true, name: true, email: true } } },
  });
  if (!turf) throw new ApiError(404, 'Turf not found');
  return turf;
}

export async function assertOwnership(turfId: number, userId: number, role: string) {
  const turf = await prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf) throw new ApiError(404, 'Turf not found');
  if (turf.ownerId !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'You do not have permission to modify this turf');
  }
  return turf;
}

export async function updateTurf(
  turfId: number,
  userId: number,
  role: string,
  input: UpdateTurfInput
) {
  await assertOwnership(turfId, userId, role);

  if (input.sportIds) {
    await prisma.turfSport.deleteMany({ where: { turfId } });
  }
  if (input.facilityIds) {
    await prisma.turfFacility.deleteMany({ where: { turfId } });
  }

  return prisma.turf.update({
    where: { id: turfId },
    data: {
      name: input.name,
      description: input.description,
      address: input.address,
      city: input.city,
      latitude: input.latitude,
      longitude: input.longitude,
      ...(input.sportIds && {
        turfSports: { create: input.sportIds.map((sportId) => ({ sportId })) },
      }),
      ...(input.facilityIds && {
        facilities: { create: input.facilityIds.map((facilityId) => ({ facilityId })) },
      }),
    },
    include: turfInclude,
  });
}

export async function deleteTurf(turfId: number, userId: number, role: string) {
  await assertOwnership(turfId, userId, role);
  await prisma.turf.delete({ where: { id: turfId } });
}

export async function addTurfImage(turfId: number, userId: number, role: string, url: string) {
  await assertOwnership(turfId, userId, role);
  return prisma.turfImage.create({ data: { turfId, url } });
}

export async function deleteTurfImage(
  turfId: number,
  imageId: number,
  userId: number,
  role: string
) {
  await assertOwnership(turfId, userId, role);
  const image = await prisma.turfImage.findUnique({ where: { id: imageId } });
  if (!image || image.turfId !== turfId) {
    throw new ApiError(404, 'Turf image not found');
  }
  await prisma.turfImage.delete({ where: { id: imageId } });
}

interface TurfAggregate {
  id: number;
  startingPrice: number | null;
  avgRating: number;
  reviewCount: number;
}

/**
 * Compute per-turf price/rating aggregates in the database, then apply
 * price/rating filters and sorting on that compact index. Only the rows for the
 * requested page are hydrated — the previous implementation loaded every
 * matching turf (with images, sports, slots and reviews) into memory.
 */
async function getTurfAggregates(where: Prisma.TurfWhereInput): Promise<TurfAggregate[]> {
  const turfs = await prisma.turf.findMany({ where, select: { id: true } });
  if (turfs.length === 0) return [];
  const turfIds = turfs.map((t) => t.id);

  const [priceGroups, ratingGroups] = await Promise.all([
    prisma.timeSlot.groupBy({
      by: ['turfId'],
      where: { turfId: { in: turfIds }, isActive: true },
      _min: { price: true },
    }),
    prisma.review.groupBy({
      by: ['turfId'],
      where: { turfId: { in: turfIds } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  const priceByTurf = new Map(priceGroups.map((g) => [g.turfId, g._min.price]));
  const ratingByTurf = new Map(
    ratingGroups.map((g) => [g.turfId, { avg: g._avg.rating ?? 0, count: g._count.rating }])
  );

  return turfIds.map((id) => {
    const rating = ratingByTurf.get(id);
    return {
      id,
      startingPrice: priceByTurf.has(id) ? Number(priceByTurf.get(id)) : null,
      avgRating: rating?.avg ?? 0,
      reviewCount: rating?.count ?? 0,
    };
  });
}

export async function getTurfs(query: GetTurfsQuery) {
  const { search, city, sportId, minPrice, maxPrice, minRating, sortBy, page, limit } = query;

  const where: Prisma.TurfWhereInput = { status: 'APPROVED' };
  if (search) where.name = { contains: search };
  if (city) where.city = { contains: city };
  if (sportId) where.turfSports = { some: { sportId } };

  let results = await getTurfAggregates(where);

  if (minPrice !== undefined) {
    results = results.filter((t) => t.startingPrice !== null && t.startingPrice >= minPrice);
  }
  if (maxPrice !== undefined) {
    results = results.filter((t) => t.startingPrice !== null && t.startingPrice <= maxPrice);
  }
  if (minRating !== undefined) {
    results = results.filter((t) => t.avgRating >= minRating);
  }

  if (sortBy === 'price_asc') {
    results.sort((a, b) => (a.startingPrice ?? Infinity) - (b.startingPrice ?? Infinity));
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => (b.startingPrice ?? -Infinity) - (a.startingPrice ?? -Infinity));
  } else if (sortBy === 'rating') {
    results.sort((a, b) => b.avgRating - a.avgRating);
  } else {
    results.sort((a, b) => b.reviewCount - a.reviewCount);
  }

  const total = results.length;
  const pageSlice = results.slice((page - 1) * limit, page * limit);
  const pageIds = pageSlice.map((t) => t.id);

  if (pageIds.length === 0) {
    return { turfs: [], total, page, totalPages: Math.ceil(total / limit) };
  }

  const rows = await prisma.turf.findMany({
    where: { id: { in: pageIds } },
    include: {
      images: true,
      turfSports: { include: { sport: true } },
    },
  });

  const rowById = new Map(rows.map((row) => [row.id, row]));
  const turfs = pageSlice.map((aggregate) => ({
    ...rowById.get(aggregate.id)!,
    startingPrice: aggregate.startingPrice,
    avgRating: aggregate.avgRating,
    reviewCount: aggregate.reviewCount,
  }));

  return { turfs, total, page, totalPages: Math.ceil(total / limit) };
}
