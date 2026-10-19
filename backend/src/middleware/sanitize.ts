import { Request, Response, NextFunction } from 'express';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const RAW_KEYS = new Set(['password', 'currentPassword', 'newPassword', 'confirmPassword']);

function stripTags(value: string): string {
  return value.replace(/<[^>]*>/g, '').trim();
}

function sanitizeValue(value: unknown, key: string): unknown {
  if (typeof value === 'string') return RAW_KEYS.has(key) ? value : stripTags(value);
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item, key));
  if (value && typeof value === 'object') return sanitizeObject(value as Record<string, unknown>);
  return value;
}

function sanitizeObject(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    result[key] = sanitizeValue(obj[key], key);
  }
  return result;
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    req.body = sanitizeObject(req.body as Record<string, unknown>);
  }
  next();
}
