import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  getDiscoverCategories,
  setDiscoverCategoriesLoaderForTests,
} from "../src/services/discoverCategories.ts";

afterEach(() => setDiscoverCategoriesLoaderForTests(null));

test("returns the five D1 topics in order as coming soon", async () => {
  const result = await getDiscoverCategories();
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.deepEqual(result.data, [
    {
      id: "technology",
      title: "Technology",
      description: "Explore coding, devices, AI and how digital things work.",
      iconKey: "cpu",
      status: "coming_soon",
      route: null,
      actionLabel: null,
    },
    {
      id: "finance",
      title: "Finance",
      description: "Learn about money, saving, budgeting and how businesses earn it.",
      iconKey: "coins",
      status: "coming_soon",
      route: null,
      actionLabel: null,
    },
    {
      id: "skills",
      title: "Skills",
      description: "Build practical abilities you can use now, from making things to working with people.",
      iconKey: "wrench",
      status: "coming_soon",
      route: null,
      actionLabel: null,
    },
    {
      id: "hobbies",
      title: "Hobbies",
      description: "Try activities you enjoy in your free time and see where they lead.",
      iconKey: "palette",
      status: "coming_soon",
      route: null,
      actionLabel: null,
    },
    {
      id: "talents",
      title: "Talents",
      description: "Notice what you are naturally good at and find ways to use it.",
      iconKey: "star",
      status: "coming_soon",
      route: null,
      actionLabel: null,
    },
  ]);
});

test("allows an empty category response", async () => {
  setDiscoverCategoriesLoaderForTests(async () => []);
  assert.deepEqual(await getDiscoverCategories(), { ok: true, data: [] });
});

test("normalizes loader failures to a safe service error", async () => {
  setDiscoverCategoriesLoaderForTests(async () => {
    throw new Error("internal database detail");
  });
  const result = await getDiscoverCategories();

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, "NETWORK");
    assert.ok(!result.error.message.includes("internal database detail"));
  }
});
