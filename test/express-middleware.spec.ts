/// <reference path="./express5.d.ts" />
import express4 from "express";
import express5 from "express5";
import type { Express, NextFunction, Request, Response } from "express";
import {
  BadRequestError,
  KitHttpError,
  KitHttpErrorConfig,
  MethodNotAllowedError,
  NotFoundError,
  UnauthorizedError,
} from "http-error-kit";
import { KitGeneralError } from "http-error-kit/generic";
import {
  KitExpressMiddleware,
  KitExpressNotFoundHandler,
  type IKitExpressMiddlewareOptions,
} from "../src";
import { request } from "./helpers";

type Route = (req: Request, res: Response, next: NextFunction) => unknown;

const versions: [string, () => Express][] = [
  ["Express 4", () => express4()],
  ["Express 5", () => express5()],
];

describe.each(versions)("%s", (_name, createApp) => {
  const build = (
    route: Route,
    options?: IKitExpressMiddlewareOptions,
  ): Express => {
    const app = createApp();
    app.use(express4.json({ limit: "10b" }));
    app.all("/r", route);
    app.use(KitExpressNotFoundHandler());
    app.use(KitExpressMiddleware(options));
    return app;
  };

  afterEach(() => {
    KitHttpErrorConfig.resetFormatter();
    jest.restoreAllMocks();
  });

  describe("kit errors", () => {
    it("sends status and JSON body of a KitGeneralError", async () => {
      const app = build(() => {
        throw new BadRequestError("Invalid email", { field: "email" });
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(400);
      expect(res.type).toMatch(/^application\/json/);
      expect(JSON.parse(res.text)).toEqual({
        statusCode: 400,
        message: "Invalid email",
        details: { field: "email" },
      });
    });

    it("sends a KitHttpError with its formatter output", async () => {
      const app = build(() => {
        throw new KitHttpError(409, "Taken").setFormatter((s, m) => ({
          code: s,
          error: m,
        }));
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(409);
      expect(JSON.parse(res.text)).toEqual({ code: 409, error: "Taken" });
    });

    it("sends the error's headers", async () => {
      const app = build(() => {
        throw new UnauthorizedError("Token expired").setHeader(
          "WWW-Authenticate",
          'Bearer realm="api"',
        );
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(401);
      expect(res.headers.get("www-authenticate")).toBe('Bearer realm="api"');
    });

    it("answers errors passed to next() in async routes", async () => {
      const app = build(async (_req, _res, next) => {
        await Promise.resolve();
        next(new MethodNotAllowedError().setHeader("Allow", "GET"));
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(405);
      expect(res.headers.get("allow")).toBe("GET");
    });

    it("sends Problem Details as application/problem+json", async () => {
      KitHttpErrorConfig.useProblemDetails();
      const app = build(() => {
        throw new NotFoundError("User 42 not found", { userId: "42" });
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(404);
      expect(res.type).toMatch(/^application\/problem\+json/);
      expect(JSON.parse(res.text)).toMatchObject({
        title: "Not Found",
        status: 404,
        detail: "User 42 not found",
        userId: "42",
      });
    });

    it("keeps a KitGeneralError created directly", async () => {
      const app = build(() => {
        throw new KitGeneralError(422, "Unprocessable");
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(422);
      expect(JSON.parse(res.text)).toMatchObject({ message: "Unprocessable" });
    });
  });

  describe("unknown errors", () => {
    it("are left to Express when handleUnknownErrors is off", async () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      const app = build(() => {
        throw new Error("SECRET");
      });
      const res = await request(app, "/r");
      expect(res.status).toBe(500);
      expect(res.type).toMatch(/^text\/html/);
    });

    it.each([
      ["an Error", new Error("SECRET")],
      ["a string", "SECRET"],
      ["an object", { message: "SECRET" }],
    ])("mask %s as a 500 with handleUnknownErrors", async (_n, thrown) => {
      const app = build(
        () => {
          throw thrown;
        },
        { handleUnknownErrors: true },
      );
      const res = await request(app, "/r");
      expect(res.status).toBe(500);
      expect(res.type).toMatch(/^application\/json/);
      expect(res.text).not.toContain("SECRET");
      expect(JSON.parse(res.text)).toEqual({
        statusCode: 500,
        message: "Internal Server Error",
      });
    });

    it("throw null is no error to Express: the next route answers", async () => {
      const app = build(
        () => {
          throw null;
        },
        { handleUnknownErrors: true },
      );
      const res = await request(app, "/r");
      expect(res.status).toBe(404);
      expect(JSON.parse(res.text)).toEqual({
        statusCode: 404,
        message: "Not Found",
      });
    });

    it("are masked as Problem Details when that is on", async () => {
      KitHttpErrorConfig.useProblemDetails();
      const app = build(
        () => {
          throw new Error("SECRET");
        },
        { handleUnknownErrors: true },
      );
      const res = await request(app, "/r");
      expect(res.status).toBe(500);
      expect(res.type).toMatch(/^application\/problem\+json/);
      expect(res.text).not.toContain("SECRET");
    });

    it("keep Express's own 4xx status: malformed JSON", async () => {
      const app = build((_req, res) => res.end(), {
        handleUnknownErrors: true,
      });
      const res = await request(app, "/r", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{bad",
      });
      expect(res.status).toBe(400);
      expect(res.type).toMatch(/^application\/json/);
      expect(JSON.parse(res.text)).toMatchObject({ statusCode: 400 });
    });

    it("keep Express's own 4xx status: body too large", async () => {
      const app = build((_req, res) => res.end(), {
        handleUnknownErrors: true,
      });
      const res = await request(app, "/r", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ a: "0123456789" }),
      });
      expect(res.status).toBe(413);
      expect(JSON.parse(res.text)).toMatchObject({ statusCode: 413 });
    });
  });

  describe("unknown routes", () => {
    it("answer 404 in the kit's format", async () => {
      const res = await request(
        build(() => undefined),
        "/missing?q=1",
      );
      expect(res.status).toBe(404);
      expect(res.type).toMatch(/^application\/json/);
      expect(JSON.parse(res.text)).toEqual({
        statusCode: 404,
        message: "Not Found",
      });
    });

    it("carry the path, without the query, as the Problem Details instance", async () => {
      KitHttpErrorConfig.useProblemDetails();
      const res = await request(
        build(() => undefined),
        "/missing?q=1",
      );
      expect(res.status).toBe(404);
      expect(res.type).toMatch(/^application\/problem\+json/);
      expect(JSON.parse(res.text)).toMatchObject({
        title: "Not Found",
        status: 404,
        instance: "/missing",
      });
    });
  });

  describe("logging", () => {
    it("logs with console.error when log is true", async () => {
      const spy = jest.spyOn(console, "error").mockImplementation(() => {
        /* silenced */
      });
      const error = new BadRequestError();
      await request(
        build(
          () => {
            throw error;
          },
          { log: true },
        ),
        "/r",
      );
      expect(spy).toHaveBeenCalledWith(error);
    });

    it("calls a custom logger with the error and the request", async () => {
      const log = jest.fn();
      const error = new BadRequestError();
      await request(
        build(
          () => {
            throw error;
          },
          { log },
        ),
        "/r",
      );
      expect(log).toHaveBeenCalledWith(
        error,
        expect.objectContaining({ path: "/r" }),
      );
    });

    it("does not log by default", async () => {
      const spy = jest.spyOn(console, "error");
      await request(
        build(() => {
          throw new BadRequestError();
        }),
        "/r",
      );
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe("errors after the response started", () => {
    it("are handed to Express, which closes the connection", async () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      const app = build((_req, res, next) => {
        res.status(200).write("partial");
        next(new BadRequestError());
      });
      await expect(request(app, "/r")).rejects.toThrow();
    });
  });
});

describe("KitExpressMiddleware without a server", () => {
  const res = { headersSent: false } as Response;

  it("passes a failing logger's error to next", () => {
    const failure = new Error("logger down");
    const next = jest.fn();
    KitExpressMiddleware({
      log: () => {
        throw failure;
      },
    })(new BadRequestError(), {} as Request, res, next);
    expect(next).toHaveBeenCalledWith(failure);
  });
});
