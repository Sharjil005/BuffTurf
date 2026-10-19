import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse({ body: req.body, query: req.query, params: req.params });
      // Persist coerced/defaulted body values so downstream code gets typed data.
      // (`req.query` is a getter-only property in Express 5, so it is left as-is
      // and parsed by the handlers that need the transformed shape.)
      if (parsed && typeof parsed === 'object' && 'body' in parsed) {
        req.body = parsed.body;
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const message = err.issues.map((i) => i.message).join(', ');
        return next(new ApiError(400, message));
      }
      next(err);
    }
  };
}
