import assert from "node:assert/strict";
import { act, createElement } from "react";
import TestRenderer from "react-test-renderer";
import { afterEach, test } from "node:test";
import { useDiscoverCategories } from "../src/hooks/useDiscoverCategories.ts";
import {
  MOCK_DISCOVER_CATEGORIES,
  setDiscoverCategoriesLoaderForTests,
} from "../src/services/discoverCategories.ts";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mountHook() {
  let current;
  function Probe() {
    current = useDiscoverCategories();
    return null;
  }

  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(createElement(Probe));
    await tick();
  });
  return {
    get current() { return current; },
    renderer,
  };
}

afterEach(() => setDiscoverCategoriesLoaderForTests(null));

test("moves from loading to ready and reload returns to loading", async () => {
  const pendingLoads = [];
  setDiscoverCategoriesLoaderForTests(() => new Promise((resolve) => { pendingLoads.push(resolve); }));
  const hook = await mountHook();
  assert.equal(hook.current.status, "loading");

  act(() => hook.current.reload());
  assert.equal(hook.current.status, "loading");
  assert.equal(pendingLoads.length, 2);

  await act(async () => {
    pendingLoads[0]([]);
    await tick();
  });
  assert.equal(hook.current.status, "loading", "An older request must not replace the newest loading state.");

  await act(async () => {
    pendingLoads[1](MOCK_DISCOVER_CATEGORIES);
    await tick();
  });
  assert.equal(hook.current.status, "ready");
  if (hook.current.status === "ready") {
    assert.deepEqual(hook.current.categories, MOCK_DISCOVER_CATEGORIES);
  }
  act(() => hook.renderer.unmount());
});

test("represents an empty category list as ready with an empty array", async () => {
  setDiscoverCategoriesLoaderForTests(async () => []);
  const hook = await mountHook();

  assert.equal(hook.current.status, "ready");
  if (hook.current.status === "ready") assert.deepEqual(hook.current.categories, []);
  act(() => hook.renderer.unmount());
});

test("represents loader failures as a safe error state", async () => {
  setDiscoverCategoriesLoaderForTests(async () => {
    throw new Error("internal database detail");
  });
  const hook = await mountHook();

  assert.equal(hook.current.status, "error");
  if (hook.current.status === "error") {
    assert.match(hook.current.message, /could not reach|try again/i);
    assert.ok(!hook.current.message.includes("internal database detail"));
  }
  act(() => hook.renderer.unmount());
});
