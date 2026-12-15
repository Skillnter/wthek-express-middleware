import type { NextFunction, Request, Response } from "express";
import { serializeKitError } from "http-error-kit";
import type { IKitExpressMiddlewareOptions } from "../interfaces";
import { logError, sendSerializedError } from "../utils";

/**
 * Express error-handling middleware for `http-error-kit`. Answers kit errors
 * with their status, headers, content type and body (Problem Details when
 * `KitHttpErrorConfig.useProblemDetails()` is on). Errors from either build of
 * the kit (ES module or CommonJS) are recognised.
 *
 * Register it after all routes. Express 5 forwards errors thrown in async
 * routes; on Express 4, pass them to `next(error)`.
 *
 * @param {IKitExpressMiddlewareOptions} [options] - Logging and unknown-error handling.
 * @returns {Function} Express error middleware `(error, req, res, next) => void`.
 *
 * @example
 * ```typescript
 * import express from "express";
 * import { BadRequestError } from "http-error-kit";
 * import {
 *   KitExpressMiddleware,
 *   KitExpressNotFoundHandler,
 * } from "@wthek/express-middleware";
 *
 * const app = express();
 * app.get("/items", () => {
 *   throw new BadRequestError("Invalid item request");
 * });
 * app.use(KitExpressNotFoundHandler());
 * app.use(KitExpressMiddleware({ handleUnknownErrors: true }));
 * ```
 */
export function KitExpressMiddleware(
  options?: IKitExpressMiddlewareOptions,
): (error: unknown, req: Request, res: Response, next: NextFunction) => void {
  const { log = false, handleUnknownErrors = false } = options ?? {};

  return (
    error: unknown,
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    try {
      logError(error, req, log);

      // Once headers are out, only Express's default handler can end the
      // response safely.
      if (res.headersSent) {
        next(error);
        return;
      }

      const out = serializeKitError(error, { handleUnknownErrors });
      if (!out) {
        next(error);
        return;
      }
      sendSerializedError(res, out);
    } catch (failure) {
      next(failure);
    }
  };
}
