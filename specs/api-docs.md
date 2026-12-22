# API docs

## Goal

A client developer learns the whole API from one OpenAPI spec, `docs/openapi.yaml`, and tries every endpoint from a Swagger UI page served by the API itself.

The docs only describe the API; they add no product feature, so PRD.md's "no other rules or features" does not apply to them.

## Behavior

Done when:

1. `GET /docs` serves a Swagger UI page that shows `docs/openapi.yaml`.
2. `GET /docs/openapi.yaml` serves the spec file itself, ready to import into Postman, Insomnia or a client generator.
3. Both work without a session, in every environment, `production` included.
4. The page works fully offline: the API serves every file the page loads, and the page contacts no other site.
5. `GET /docs/` shows the same page as `GET /docs`. Every other path under `/docs` that is not the spec or a file the page loads returns `404 { message: "Route not found" }`, `/docs/openapi.json` included: the spec is served as YAML only.
6. The spec covers every endpoint the routers in `src/` serve: path, method, inputs, success response and errors. Its descriptions and examples are in English.
7. The spec describes the API as it behaves today, including behavior the customer has not confirmed (PRD.md, "Current behavior"). It describes that behavior as plain fact.
8. The spec's description of authentication states that in `production` the session cookie is sent only over HTTPS.
9. Each endpoint lists every error status it can return, from this set:
   - `400`: validation error, body `{ message, errors: { field: [...] } }`.
   - `401`: no valid session, or wrong email or password.
   - `404`: media item not found; another user's item is one too.
   - `409`: email already taken.
10. The spec states once, for the whole API, that any endpoint can return `500 { message: "Internal server error" }`, and that any unknown route returns `404 { message: "Route not found" }`.
11. Every request and every response in the spec has an example. The login example uses the demo user from README.md, so it works after `npm run db:reset`. Media examples look like the seed data.
12. "Try it out" sends real requests to the server that served the page. After `POST /auth/login` from the page, the browser keeps the `session` cookie, and protected endpoints work from the page. The page has no separate field for a token or cookie.
13. README.md has a short section that links to `http://localhost:3000/docs`.
14. The API's own behavior is unchanged: every existing endpoint returns what it returned before.

## Edge cases

- "Try it out" on a protected endpoint before login returns `401`, as the spec documents.
- After `POST /auth/logout` from the page, protected endpoints return `401` again.
- "Try it out" changes real data of the logged-in user, like any other client.
- In `production` over plain HTTP, login from the page succeeds, but protected endpoints return `401`: the browser does not send the HTTPS-only cookie back.
- On a server without the seed, the login example returns `401`: the demo user does not exist there.
- The spec shows the current rejections as documented `400` responses, for example `{"rating": null}` on `PATCH /media/{id}` and unknown keys in a request body. It shows that the list ignores unknown query parameters.

## Out of scope

- Generating the spec from code: the spec is written and kept by hand.
- An automated check that the spec matches the code. The spec stays in step through the rule in CLAUDE.md: an endpoint change updates the spec in the same change.
- Any change to API behavior, including the open questions in PRD.md.

## Open questions

None.
