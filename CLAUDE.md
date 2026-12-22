# mediateka-api

REST API for a personal media list: Express 5, Prisma 7 on SQLite, Zod 4, Node 24+ running TypeScript directly (no build step).

## Docs

- `PRD.md`: read it before you change what the API does: business rules, validation limits, a new endpoint or field, or any question about rating, status or who sees which items. Its open questions are unanswered by the customer: keep the current behavior there and ask the user.
- `ROADMAP.md`: read it when you pick the next task or when the user names a planned task.
- `docs/openapi.yaml`: the OpenAPI spec. When you add, remove or change an endpoint, update it in the same change.
- `specs/`: one spec per feature. Read the feature's spec before you build or change that feature.

## Layout

Each feature folder (`src/auth/`, `src/media/`) has `*.router.ts` → `*.schema.ts` → `*.controller.ts` → `*.service.ts`. Routers wire middleware, controllers read validated input, services hold the Prisma access and throw errors. Follow this split for new code.

## Reuse these

Middleware and helpers:

- `validate({ body, query, params })` (`src/middleware/validate.ts`) for every request input. Parsed body replaces `req.body`; parsed query and params land in `res.locals.query` and `res.locals.params`. Read them from there, typed as in `src/media/media.controller.ts`.
- `authenticate` and `getAuthUser(res)` (`src/middleware/authenticate.ts`) for protected routes and the current user. Cookie work goes through `readSessionToken`, `setSessionCookie`, `clearSessionCookie`.
- `hashToken` (`src/helpers/hash-token.ts`) for session token hashes.
- `applyCompletionRule` (`src/media/completion-rule.ts`) for every create or update that touches status, rating or completedAt.
- `errorHandler` (`src/middleware/error-handler.ts`) shapes every error. Throw `http-errors` (`createError(404, "...")`) or let a `ZodError` propagate; Express 5 catches async throws. Validation errors come out as `400 { message, errors: { field: [...] } }`.
- `env` (`src/config/env.ts`), `prisma` (`src/db/prisma.ts`), `logger` (`src/logger.ts`) are the singletons.

Zod schemas:

- Auth (`src/auth/auth.schema.ts`): `registerSchema`, `loginSchema`; both build on the module-local `emailSchema`.
- Media (`src/media/media.schema.ts`): `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`, plus their inferred types.
- Extend these schemas rather than writing parallel ones.

## Checks

Run all three after a change; each passed clean on the current code:

- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

## Gotchas

- **User isolation:** every media query filters by `userId` in `where`, and a miss on another user's item is a 404. Return items through `mediaSelect` (`src/media/media.service.ts`) so `userId` stays private.
- **Imports** end in `.ts`, and `erasableSyntaxOnly` allows only type syntax that erases: use union types and `as const` objects instead of `enum`, `namespace` or constructor parameter properties.
- **Prisma enums and client** come from `generated/prisma/` (gitignored, created by `prisma generate`). Media enum schemas are built from them, so a new enum value starts in `prisma/schema.prisma`.
- **Request bodies** use `z.strictObject`, so unknown keys are a 400. The list query uses `z.object` and ignores unknown params.
- **Rating** is never nullable in the schemas; leaving `completed` is what clears it.
- **`npm run format`** rewrites files; `format:check` is the read-only one.
- **`npm run db:reset`** wipes and reseeds `dev.db`; ask the user before running it.
