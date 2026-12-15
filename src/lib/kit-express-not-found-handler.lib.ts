import type { NextFunction, Request, Response } from "express";
import { NotFoundError } from "http-error-kit";

/**
 * Answers requests that no route matched with a kit `NotFoundError`, so they
 * get the same format as every other error (Problem Details when it's on, with
 * the path as `instance`) instead of Express's HTML page.
 *
 * Register it after all routes and before `KitExpressMiddleware`.
 *
 * @returns {Function} Express middleware `(req, res, next) => void`.
 *
 * @example
 * ```typescript
 * app.use(KitExpressNotFoundHandler());
 * app.use(KitExpressMiddleware());
 * ```
 */
export function KitExpressNotFoundHandler(): (
  req: Request,
  res: Response,
  next: NextFunction,
) => void {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const [path] = req.originalUrl.split("?");
    next(new NotFoundError(undefined, undefined, path));
  };
}
