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
  let resolveInitial;
  setDiscoverCategoriesLoaderForTests(() => new Promise((resolve) => { resolveInitial = resolve; }));
  const hook = await mountHook();
  assert.equal(hook.current.status, "loading");

  await act(async () => {
    resolveInitial(MOCK_DISCOVER_CATEGORIES);
    await tick();
  });
  assert.equal(hook.current.status, "ready");
  if (hook.current.status === "ready") {
    assert.deepEqual(hook.current.categories, MOCK_DISCOVER_CATEGORIES);
  }

  let resolveReload;
  setDiscoverCategoriesLoaderForTests(() => new Promise((resolve) => { resolveReload = resolve; }));
  act(() => hook.current.reload());
  assert.equal(hook.current.status, "loading");

  await act(async () => {
    resolveReload(MOCK_DISCOVER_CATEGORIES);
    await tick();
  });
  assert.equal(hook.current.status, "ready");
  act(() => hook.renderer.unmount());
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
