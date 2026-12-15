import type { Response } from "express";
import type { ErrorDetail } from "./AppError";

interface ErrorResponseBody {
  success: false;
  message: string;
  errors?: ErrorDetail[];
}

export function sendResponse<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: ErrorDetail[],
): void {
  const body: ErrorResponseBody = {
    success: false,
    message,
  };

  if (errors) {
    body.errors = errors;
  }

  res.status(statusCode).json(body);
}