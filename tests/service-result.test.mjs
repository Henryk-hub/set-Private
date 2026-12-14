import assert from "node:assert/strict";
import test from "node:test";
import { toServiceError } from "../src/services/serviceResult.ts";

test("maps submission cooldown errors to the contract RATE_LIMITED code", () => {
  assert.deepEqual(toServiceError(new Error("RATE_LIMITED")), {
    code: "RATE_LIMITED",
    message: "Please wait a little before submitting again.",
  });
});
