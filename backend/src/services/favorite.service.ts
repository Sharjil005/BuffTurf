import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';

export async function addFavorite(userId: number, turfId: number) {
  const turf = await prisma.turf.findUnique({ where: { id: turfId }, select: { id: true } });
  if (!turf) throw new ApiError(404, 'Turf not found');

  return prisma.favorite.upsert({
    where: { userId_turfId: { userId, turfId } },
    create: { userId, turfId },
    update: {},
  });
}

export async function removeFavorite(userId: number, turfId: number) {
  await prisma.favorite.deleteMany({ where: { userId, turfId } });
}

export async function getMyFavorites(userId: number) {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    select: { turfId: true },
    orderBy: { createdAt: 'desc' },
  });
  if (favorites.length === 0) return [];

  const turfIds = favorites.map((f) => f.turfId);

  const [turfs, priceGroups, ratingGroups] = await Promise.all([
    prisma.turf.findMany({
      where: { id: { in: turfIds } },
      select: {
        id: true,
        name: true,
        city: true,
        address: true,
        images: true,
        turfSports: { select: { sport: true } },
      },
    }),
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

  const turfById = new Map(turfs.map((t) => [t.id, t]));
  const priceByTurf = new Map(priceGroups.map((g) => [g.turfId, g._min.price]));
  const ratingByTurf = new Map(
    ratingGroups.map((g) => [g.turfId, { avg: g._avg.rating ?? 0, count: g._count.rating }])
  );

  return favorites
    .map(({ turfId }) => {
      const turf = turfById.get(turfId);
      if (!turf) return null;
      const rating = ratingByTurf.get(turfId);
      return {
        ...turf,
        startingPrice: priceByTurf.has(turfId) ? Number(priceByTurf.get(turfId)) : null,
        avgRating: rating?.avg ?? 0,
        reviewCount: rating?.count ?? 0,
      };
    })
    .filter((turf): turf is NonNullable<typeof turf> => turf !== null);
}
