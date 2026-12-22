import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";

// Only these paths are served; any other /docs path falls through to the
// app's 404 handler.
const pagePath = join(import.meta.dirname, "docs.html");
const specPath = join(import.meta.dirname, "..", "..", "docs", "openapi.yaml");
const assetPaths = {
  "/swagger-ui.css": "swagger-ui-dist/swagger-ui.css",
  "/swagger-ui-bundle.js": "swagger-ui-dist/swagger-ui-bundle.js",
} as const;

export const docsRouter = Router();

// Express routing is not strict, so this matches both /docs and /docs/.
docsRouter.get("/", (_req, res) => {
  res.sendFile(pagePath);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile(specPath);
});

for (const [route, specifier] of Object.entries(assetPaths)) {
  const filePath = fileURLToPath(import.meta.resolve(specifier));
  docsRouter.get(route, (_req, res) => {
    res.sendFile(filePath);
  });
}
