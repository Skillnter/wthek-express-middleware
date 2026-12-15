import type { Request } from "express";
import type { IKitExpressMiddlewareOptions } from "../interfaces";

/**
 * Logs an error as the `log` option asks: with `console.error` for `true`, with
 * the given function for a function, and not at all otherwise.
 *
 * @param {unknown} error - The error the middleware received.
 * @param {Request} req - The request being answered.
 * @param {IKitExpressMiddlewareOptions["log"]} log - The `log` option.
 * @returns {void} Does not return a value.
 */
export const logError = (
  error: unknown,
  req: Request,
  log: IKitExpressMiddlewareOptions["log"],
): void => {
  if (typeof log === "function") {
    log(error, req);
  } else if (log) {
    console.error(error);
  }
};
