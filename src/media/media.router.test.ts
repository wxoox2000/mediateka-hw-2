import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  describe("sorted by rating", () => {
    beforeEach(async () => {
      // Created oldest to newest.
      const items = [
        { title: "Three old", status: "completed", rating: 3 },
        { title: "Unrated completed", status: "completed" },
        { title: "Five", status: "completed", rating: 5 },
        { title: "Planned", status: "planned" },
        { title: "One", status: "completed", rating: 1 },
        { title: "Three new", status: "completed", rating: 3 },
      ];
      for (const item of items) {
        await agent.post("/media").send({ type: "book", ...item });
      }
    });

    const titles = (res: request.Response) =>
      (res.body as { items: { title: string }[] }).items.map((i) => i.title);

    it("puts the highest rating first and unrated items last", async () => {
      const res = await agent.get("/media?rating=descending");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ rating: "descending", totalItems: 6 });
      expect(titles(res)).toEqual([
        "Five",
        "Three new",
        "Three old",
        "One",
        "Planned",
        "Unrated completed",
      ]);
    });

    it("puts the lowest rating first and unrated items last", async () => {
      const res = await agent.get("/media?rating=ascending");

      expect(res.body).toMatchObject({ rating: "ascending" });
      expect(titles(res)).toEqual([
        "One",
        "Three new",
        "Three old",
        "Five",
        "Planned",
        "Unrated completed",
      ]);
    });

    it("keeps the newest first with rating=none or no rating", async () => {
      const withNone = await agent.get("/media?rating=none");
      const without = await agent.get("/media");

      expect(withNone.body).toMatchObject({ rating: "none" });
      expect(without.body).toMatchObject({ rating: "none" });
      expect(titles(withNone)).toEqual(titles(without));
      expect(titles(without)).toEqual([
        "Three new",
        "One",
        "Planned",
        "Five",
        "Unrated completed",
        "Three old",
      ]);
    });

    it("works with the status filter and pagination", async () => {
      const res = await agent.get(
        "/media?status=completed&rating=descending&page=2&perPage=2",
      );

      expect(res.body).toMatchObject({
        page: 2,
        perPage: 2,
        totalItems: 5,
        totalPages: 3,
      });
      expect(titles(res)).toEqual(["Three old", "One"]);
    });

    it("rejects an unknown sort value", async () => {
      const res = await agent.get("/media?rating=desc");

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.rating");
    });
  });

  describe("filtered by type", () => {
    beforeEach(async () => {
      // Created oldest to newest.
      const items = [
        { title: "Dune", type: "book", status: "completed", rating: 4 },
        { title: "Arrival", type: "movie", status: "completed", rating: 5 },
        { title: "Hades", type: "game", status: "planned" },
        { title: "Dark", type: "series", status: "in_progress" },
        { title: "Solaris", type: "book", status: "planned" },
        { title: "Her", type: "movie", status: "completed", rating: 2 },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    const titles = (res: request.Response) =>
      (res.body as { items: { title: string }[] }).items.map((i) => i.title);

    it("returns only items of one type", async () => {
      const res = await agent.get("/media?type=book");

      expect(res.status).toBe(200);
      expect(titles(res)).toEqual(["Solaris", "Dune"]);
      expect(res.body).toMatchObject({ totalItems: 2, totalPages: 1 });
    });

    it("returns items of any listed type, newest first", async () => {
      const res = await agent.get("/media?type=book,movie");

      expect(titles(res)).toEqual(["Her", "Solaris", "Arrival", "Dune"]);
      expect(res.body).toMatchObject({ totalItems: 4 });
    });

    it("returns every type without a type parameter", async () => {
      const res = await agent.get("/media");

      expect(res.body).toMatchObject({ totalItems: 6 });
    });

    it("trims values and counts a repeated type once", async () => {
      const spaced = await agent.get("/media?type=book,%20movie%20");
      const repeated = await agent.get("/media?type=book,book");

      expect(spaced.status).toBe(200);
      expect(titles(spaced)).toEqual(["Her", "Solaris", "Arrival", "Dune"]);
      expect(repeated.status).toBe(200);
      expect(titles(repeated)).toEqual(["Solaris", "Dune"]);
    });

    it("works with the status filter, the sort and pagination", async () => {
      const res = await agent.get(
        "/media?type=book,movie&status=completed&rating=descending&page=2&perPage=2",
      );

      expect(res.body).toMatchObject({
        page: 2,
        perPage: 2,
        rating: "descending",
        totalItems: 3,
        totalPages: 2,
      });
      expect(titles(res)).toEqual(["Her"]);
    });

    it("returns an empty list when no item matches", async () => {
      const res = await agent.get("/media?type=game&status=completed");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [],
        totalItems: 0,
        totalPages: 0,
      });
    });

    it("keeps the response fields unchanged", async () => {
      const res = await agent.get("/media?type=book");

      expect(Object.keys(res.body as object).sort()).toEqual([
        "items",
        "page",
        "perPage",
        "rating",
        "totalItems",
        "totalPages",
      ]);
    });

    it.each([
      "type=film",
      "type=Book",
      "type=book,film",
      "type=",
      "type=book,,movie",
      "type=book,",
      "type=book,%20,movie",
      "type=book&type=movie",
    ])("rejects %s", async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    });

    it("ignores a misspelled parameter name", async () => {
      const res = await agent.get("/media?tpye=book");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ totalItems: 6 });
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items with a type filter", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });
});
