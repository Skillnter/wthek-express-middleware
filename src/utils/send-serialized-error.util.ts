import type { Response } from "express";
import type { ISerializedKitError } from "http-error-kit";

/**
 * Sends the response `serializeKitError` built: its status, headers, content
 * type (`application/problem+json` under Problem Details) and JSON body.
 *
 * @param {Response} res - The Express response.
 * @param {ISerializedKitError} out - The serialized error.
 * @returns {void} Does not return a value.
 */
export const sendSerializedError = (
  res: Response,
  out: ISerializedKitError,
): void => {
  res
    .status(out.status)
    .set(out.headers)
    .type(out.contentType)
    .send(JSON.stringify(out.body));
};
