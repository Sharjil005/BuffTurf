import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

function mapPrismaError(err: unknown): { status: number; message: string } | null {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) return null;

  switch (err.code) {
    case 'P2002':
      return { status: 409, message: 'A record with these details already exists' };
    case 'P2003':
      return { status: 400, message: 'Referenced record does not exist' };
    case 'P2025':
      return { status: 404, message: 'Record not found' };
    default:
      return null;
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let statusCode = 500;
  let message = 'Internal Server Error';

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = err.issues.map((issue) => issue.message).join(', ');
  } else if ((err as any)?.name === 'MulterError') {
    statusCode = 400;
    message = (err as Error).message;
  } else if (mapPrismaError(err)) {
    const mapped = mapPrismaError(err)!;
    statusCode = mapped.status;
    message = mapped.message;
  } else if (err instanceof Error) {
    // In production, never leak internal error messages (e.g. Prisma stack traces).
    message = env.NODE_ENV !== 'production' ? err.message : 'Something went wrong, please try again';
  }

  if (env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(statusCode).json({ success: false, message });
}
