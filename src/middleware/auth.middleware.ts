import type { Request, RequestHandler } from "express";
import { AppError } from "../utils/AppError";
import { verifyToken } from "../utils/jwt";
import type { JwtPayload, UserRole } from "../utils/jwt";

function extractToken(header: string | undefined): string | null {
  if (!header) {
    return null;
  }

  const value = header.trim();

  if (value.toLowerCase().startsWith("bearer ")) {
    return value.slice(7).trim() || null;
  }

  return value || null;
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    throw new AppError(401, "Authentication required: token is missing");
  }

  try {
    req.user = verifyToken(token);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  next();
};

export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to perform this action");
    }

    next();
  };
}

export function getAuthUser(req: Request): JwtPayload {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  return req.user;
}