# Official @wthek Extension – Express Middleware for `http-error-kit`

**Seamless Express Error Handling with @wthek**

_Built for applications powered by [http-error-kit][http-error-kit], this middleware sends every `http-error-kit` error with its status code, headers and body, as JSON or RFC 9457 Problem Details._

> 💡 What the HEK?! Need a hassle-free way to manage error responses for `http-error-kit` errors in Express? `@wthek/express-middleware` has got you covered!

![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/skillnter/wthek-express-middleware/main.yml)
[![npm version](https://img.shields.io/npm/v/%40wthek%2Fexpress-middleware?color=brightgreen)](https://www.npmjs.com/package/@wthek/express-middleware)
[![GitHub license](https://img.shields.io/github/license/skillnter/wthek-express-middleware?color=brightgreen)](LICENSE)
[![GitHub Issues](https://img.shields.io/github/issues/Skillnter/wthek-express-middleware)](https://github.com/Skillnter/wthek-express-middleware/issues)
[![Codacy Badge](https://app.codacy.com/project/badge/Coverage/6a36f034f49c456dbdec8e52d7b55fdf)](https://app.codacy.com/gh/Skillnter/wthek-express-middleware/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_coverage)
[![Codacy Badge](https://app.codacy.com/project/badge/Grade/6a36f034f49c456dbdec8e52d7b55fdf)](https://app.codacy.com/gh/Skillnter/wthek-express-middleware/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_grade)
[![Bundle Size](https://img.shields.io/bundlejs/size/%40wthek%2Fexpress-middleware)](https://bundlejs.com/?q=%40wthek%2Fexpress-middleware)
![npms.io (final)](https://img.shields.io/npms-io/maintenance-score/%40wthek%2Fexpress-middleware?color=brightgreen)
![npm](https://img.shields.io/npm/dy/%40wthek%2Fexpress-middleware)
[![Socket Badge](https://socket.dev/api/badge/npm/package/@wthek/express-middleware/)](https://socket.dev/npm/package/@wthek/express-middleware/overview/)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-121013?logo=github&logoColor=white)](https://skillnter.github.io/wthek-express-middleware/)
[![Github Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-30363D?&logo=GitHub-Sponsors&logoColor=EA4AAA)](https://github.com/sponsors/Skillnter)
[![Open Collective](https://img.shields.io/badge/Open%20Collective-3385FF?logo=open-collective&logoColor=white)](https://opencollective.com/skillnter)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/skillnter)
[![Patreon](https://img.shields.io/badge/Patreon-F96854?logo=patreon&logoColor=white)](https://www.patreon.com/skillnter)
[![PayPal](https://img.shields.io/badge/PayPal-003087?logo=paypal&logoColor=fff)](https://www.paypal.me/skillnte)

## Features

- **Official `http-error-kit` Extension** – The recommended error handler for Express apps.
- **Status, headers and body** – Sends the error's status code, its headers (`WWW-Authenticate`, `Allow`, `Retry-After`) and its body.
- **Problem Details** – With `KitHttpErrorConfig.useProblemDetails()`, responses are RFC 9457 Problem Details sent as `application/problem+json`.
- **Unknown errors masked** – With `handleUnknownErrors`, any other error becomes a 500 that reveals nothing. Express's own 4xx errors (bad JSON, a body that is too large) keep their status.
- **Unknown routes** – `KitExpressNotFoundHandler()` answers them with a 404 in the same format, instead of Express's HTML page.
- **Production-Safe** – Once the response has started, errors go to Express's default handler, so there is no `ERR_HTTP_HEADERS_SENT` crash.
- **Configurable Logging** – Plug in your own logger (Winston, Pino, Bunyan) or use `console.error`.
- **Express 4 and 5**, ES modules and CommonJS.

## Table of Content

- [Installation](#installation)
- [Usage](#usage)
- [Async Routes: Express 4 and 5](#async-routes-express-4-and-5)
- [Middleware Options](#middleware-options)
- [Responses](#responses)
- [How It Works](#how-it-works)
- [Why Use @wthek/express-middleware?](#why-use-wthekexpress-middleware)
- [Migrating from 1.x](#migrating-from-1x)
- [AI Agent Integration](#ai-agent-integration)
- [Ecosystem](#ecosystem)
- [People](#people)
- [Donations](#donations)
- [License](#license)

## Installation

```console
npm install @wthek/express-middleware http-error-kit
```

> **Peer dependencies:** `express` (v4 or v5), and `http-error-kit` 2.x installed next to this package, as above. Your app and this package then share one copy of the kit, including its formatter configuration.

## Usage

Register `KitExpressNotFoundHandler()` and then `KitExpressMiddleware()` after all routes.

```javascript
import express from "express";
import { BadRequestError } from "http-error-kit";
import {
  KitExpressMiddleware,
  KitExpressNotFoundHandler,
} from "@wthek/express-middleware";

const app = express();
app.use(express.json());

// Routes
app.get("/", (req, res) => {
  throw new BadRequestError("Invalid request!");
});

// After all routes: unknown routes, then errors
app.use(KitExpressNotFoundHandler());
app.use(KitExpressMiddleware({ handleUnknownErrors: true }));

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
```

`KitExpressNotFoundHandler()` is optional. Without it, Express answers unknown routes with its own HTML page.

## Async Routes: Express 4 and 5

**Express 5** passes errors thrown in async routes (and rejected promises) to error middleware, so you can just throw:

```javascript
app.get("/users/:id", async (req, res) => {
  const user = await findUser(req.params.id);
  if (!user) throw new NotFoundError("User not found");
  res.json(user);
});
```

**Express 4** does not: an error thrown in an async route never reaches `KitExpressMiddleware`. Catch it and pass it to `next`:

```javascript
app.get("/users/:id", async (req, res, next) => {
  try {
    const user = await findUser(req.params.id);
    if (!user) throw new NotFoundError("User not found");
    res.json(user);
  } catch (error) {
    next(error);
  }
});
```

Errors thrown in synchronous routes reach the middleware on both versions.

## Middleware Options

`KitExpressMiddleware` accepts an optional configuration object:

```javascript
import { KitExpressMiddleware } from "@wthek/express-middleware";

app.use(
  KitExpressMiddleware({
    // Log errors via console.error
    log: true,

    // Or use a custom logger (Winston, Pino, etc.)
    // log: (error, req) => logger.error({ err: error, url: req.url }),

    // Answer errors that aren't kit errors too, instead of passing them on
    handleUnknownErrors: true,
  }),
);
```

| Option                | Type                              | Default | Description                                                                                                                                                                                                                                                                                      |
| --------------------- | --------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `log`                 | `boolean \| (error, req) => void` | `false` | When `true`, logs errors via `console.error`. When a function, calls it with the error and request.                                                                                                                                                                                              |
| `handleUnknownErrors` | `boolean`                         | `false` | When `true`, answers errors that aren't kit errors too. An error with a 4xx `status` or `statusCode` (Express's bad JSON or body-too-large errors) keeps it; anything else becomes a 500 with only the status phrase as its message. When `false`, those errors go to the next error middleware. |

## Responses

The middleware sends what `serializeKitError()` from `http-error-kit` returns:

- **Status:** the error's status code.
- **Headers:** headers set on the error with `setHeader()` or `setHeaders()`, such as `WWW-Authenticate`, `Allow` or `Retry-After`.
- **Content type:** `application/problem+json` for Problem Details, otherwise `application/json`.
- **Body:** the error's JSON body.

```javascript
// Default
throw new NotFoundError("User not found");
// 404, application/json
// { "statusCode": 404, "message": "User not found" }

// With KitHttpErrorConfig.useProblemDetails()
throw new NotFoundError("User not found", { userId: "42" });
// 404, application/problem+json
// { "type": "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5",
//   "title": "Not Found", "status": 404, "detail": "User not found", "userId": "42" }
```

Unknown routes get a `NotFoundError` with the request path (without the query string) as the Problem Details `instance`.

`throw null` and `next(null)` are not errors to Express: it moves on to the next route, so with `KitExpressNotFoundHandler()` the client gets a 404.

## How It Works

- Catches errors thrown in routes and middleware, and errors passed to `next(error)`.
- **Checks `res.headersSent`**: when the response has already started, hands the error to Express's default handler, which closes the connection.
- Kit errors (from either the ES module or the CommonJS build of `http-error-kit`) are sent with their status, headers, content type and body.
- With `handleUnknownErrors`, other errors are sent as described in [Middleware Options](#middleware-options); without it, they go to the next error middleware.
- If logging fails, the logger's error goes to the next error middleware.

## Why Use `@wthek/express-middleware`?

### The Problem

Without `@wthek/express-middleware`, every route needs manual error handling:

```javascript
// Without @wthek/express-middleware
app.get("/api/users/:id", async (req, res) => {
  try {
    const user = await findUser(req.params.id);
    if (!user) {
      return res.status(404).json({
        statusCode: 404,
        message: "User not found",
        // hope every endpoint formats errors the same way...
      });
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
```

Duplicate `try/catch` in every route. Inconsistent error shapes across endpoints. No single source of truth.

### The Solution

```javascript
// With @wthek/express-middleware (Express 5)
app.get("/api/users/:id", async (req, res) => {
  const user = await findUser(req.params.id);
  if (!user) throw new NotFoundError("User not found");
  res.json(user);
});

app.use(KitExpressNotFoundHandler());
app.use(KitExpressMiddleware({ log: true, handleUnknownErrors: true }));
```

- **No more manual error handling** – Status codes and headers come from the error class.
- **Consistent API responses** – Every error, including unknown routes, has the same format.
- **Nothing leaks** – Unknown errors become a plain 500.
- **Works with `http-error-kit` formatters** – Custom formatters and Problem Details via `KitHttpErrorConfig`.
- **Express 4 and Express 5** – Tested on both.

## Migrating from 1.x

- **Body:** the response body is now always the error's JSON (`toJSON()`), sent as a string with an explicit content type. 1.x passed the error object to `res.send()`.
- **Content type:** Problem Details responses are sent as `application/problem+json` (1.x: `application/json`).
- **Headers:** headers set on an error with `setHeader()` are now sent (1.x dropped them).
- **Unknown errors with `handleUnknownErrors`:** an error with a 4xx `status` or `statusCode`, such as Express's bad-JSON (400) and body-too-large (413) errors, keeps its status. 1.x turned every one into a 500. Other errors are still a 500, as Problem Details when that is on.
- **New:** `KitExpressNotFoundHandler()` for unknown routes.
- **Dependencies:** `http-response-status-code` is no longer a dependency of this package. Requires `http-error-kit` 2.x.

## AI Agent Integration

When building with AI coding assistants (Claude Code, Cursor, GitHub Copilot, Antigravity, Devin), add the following directive to your project's `.cursorrules`, `.github/copilot-instructions.md`, or system prompt:

```markdown
### Express Error Handling Rule

- Always throw errors using `http-error-kit` classes (e.g., `BadRequestError`, `NotFoundError`, `UnauthorizedError`).
- In Express setup, register after all routes: `app.use(KitExpressNotFoundHandler())`, then `app.use(KitExpressMiddleware({ handleUnknownErrors: true }))`.
- On Express 4, pass errors from async routes to `next(error)`; Express 5 forwards thrown errors itself.
- For validation errors, use companion transformers (e.g., `@wthek/zod-transformer`, `@wthek/valibot-transformer`).
```

Machine-readable instructions are also available in [llms.txt](llms.txt).

## Ecosystem

`@wthek/express-middleware` is part of the **WTHek** family — official extensions for [`http-error-kit`][http-error-kit]:

| Package                                                                              | Framework       | Description                                        |
| ------------------------------------------------------------------------------------ | --------------- | -------------------------------------------------- |
| **@wthek/express-middleware**                                                        | Express 4 / 5   | _You are here_                                     |
| [@wthek/fastify-middleware](https://www.npmjs.com/package/@wthek/fastify-middleware) | Fastify 4 / 5   | Error handler plugin for Fastify                   |
| [@wthek/restify-middleware](https://www.npmjs.com/package/@wthek/restify-middleware) | Restify 10 / 11 | Error handler middleware for Restify               |
| [@wthek/nestjs-middleware](https://www.npmjs.com/package/@wthek/nestjs-middleware)   | NestJS 8 – 11   | Exception filter for NestJS (Express & Fastify)    |
| [@wthek/zod-transformer](https://www.npmjs.com/package/@wthek/zod-transformer)       | Zod 3 / 4       | Transforms Zod validation errors into KitHttpError |

### Core Libraries

| Package                                                                              | Description                                            |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| [http-error-kit](https://www.npmjs.com/package/http-error-kit)                       | Structured HTTP error classes with built-in formatting |
| [http-response-status-code](https://www.npmjs.com/package/http-response-status-code) | TypeScript constants for all HTTP status codes         |

**Full list of extensions**: [Official Extensions List](https://github.com/Skillnter/http-error-kit/wiki/Official-Extensions-List)

## People

The original author of the project is [Himanshu Bansal][skillnter]

## Sponsorship & Support

`@wthek/express-middleware` is free and open source. If it saves you time, here is how you can support its development.

### For companies

- **Sponsor the project:** [GitHub Sponsors](https://github.com/sponsors/Skillnter). Company sponsors get their logo in this README.
- **Enterprise support:** available as part of the [Tidelift Subscription](https://tidelift.com/funding/github/npm/@wthek/express-middleware). Tidelift gives you commercial support and maintenance for the open-source dependencies you use, and pays the maintainers of the exact packages you depend on.

### For individuals

- [GitHub Sponsors](https://github.com/sponsors/Skillnter)
- [Buy Me A Coffee](https://www.buymeacoffee.com/skillnter)
- [PayPal](https://www.paypal.me/skillnte)
- [Patreon](https://www.patreon.com/skillnter)
- [Open Collective](https://opencollective.com/skillnter)

You can also use the following:

![BTC: bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf](https://img.shields.io/badge/BTC-bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf-brightgreen)

![ETH: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/ETH-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

![BNB: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/BNB-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

## License

`@wthek/express-middleware` project is open-sourced software licensed under the [MIT license](LICENSE) by [Himanshu Bansal][skillnter].

[skillnter]: https://github.com/Skillnter/
[http-error-kit]: https://www.npmjs.com/package/http-error-kit
