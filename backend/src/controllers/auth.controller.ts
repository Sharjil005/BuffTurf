import { Request, Response } from 'express';
import { registerUser, loginUser } from '../services/auth.service';
import { env } from '../config/env';
import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import * as userService from '../services/user.service';

const COOKIE_NAME = 'token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: COOKIE_MAX_AGE });
}

function sanitizeUser(user: {
  id: number;
  name: string;
  email: string;
  role: string;
  phone: string | null;
}) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone };
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
} as const;

export async function register(req: Request, res: Response) {
  const { user, token } = await registerUser(req.body);
  setAuthCookie(res, token);
  res.status(201).json({ success: true, user: sanitizeUser(user) });
}

export async function login(req: Request, res: Response) {
  const { user, token } = await loginUser(req.body);
  setAuthCookie(res, token);
  res.json({ success: true, user: sanitizeUser(user) });
}

export function logout(req: Request, res: Response) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ success: true, message: 'Logged out' });
}

export async function me(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: publicUserSelect,
  });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user: sanitizeUser(user) });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await userService.updateProfile(req.user!.userId, req.body);
  res.json({ success: true, user: sanitizeUser(user) });
}