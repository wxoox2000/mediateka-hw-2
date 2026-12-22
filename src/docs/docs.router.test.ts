import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it.each(["/docs", "/docs/"])(
    "serves the Swagger UI page at %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(200);
      expect(res.type).toBe("text/html");
      expect(res.text).toContain('url: "/docs/openapi.yaml"');
    },
  );

  it("loads no file from another site", async () => {
    const res = await request(app).get("/docs");

    expect(res.text).not.toMatch(/(src|href)="https?:/);
    expect(res.text).toContain("validatorUrl: null");
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("serves the OpenAPI spec", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.type).toMatch(/yaml/);
    expect(res.text).toMatch(/^openapi: 3\.1\.0/);
  });
});

describe("Swagger UI assets", () => {
  it.each(["/docs/swagger-ui.css", "/docs/swagger-ui-bundle.js"])(
    "serves %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(200);
    },
  );
});

describe("other paths under /docs", () => {
  it.each(["/docs/unknown", "/docs/openapi.json", "/docs/index.html"])(
    "returns 404 for %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: "Route not found" });
    },
  );
});
