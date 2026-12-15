import type { Request } from "express";

/**
 * Configuration options for `KitExpressMiddleware`.
 *
 * @example
 * ```typescript
 * import type { IKitExpressMiddlewareOptions } from "@wthek/express-middleware";
 *
 * const options: IKitExpressMiddlewareOptions = {
 *   log: true,
 *   handleUnknownErrors: true,
 * };
 * ```
 */
export interface IKitExpressMiddlewareOptions {
  /**
   * Logs every error the middleware sees. `true` logs with `console.error`; a
   * function receives the error and the request (for Winston, Pino, Bunyan).
   *
   * @default false
   */
  // eslint-disable-next-line no-unused-vars
  log?: boolean | ((error: unknown, req: Request) => void);

  /**
   * Answers errors that aren't `http-error-kit` errors too. Express's own 4xx
   * errors (bad JSON, a body that is too large) keep their status; anything
   * else becomes a 500 that reveals nothing about the error. When `false`,
   * those errors go to the next error handler.
   *
   * @default false
   */
  handleUnknownErrors?: boolean;
}
