import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { MOCK_ASSESSMENT } from "../src/services/mockAssessment.ts";
import { toServiceError } from "../src/services/serviceResult.ts";

const testUrl = process.env.SUPABASE_TEST_URL?.trim();
const anonKey = process.env.SUPABASE_TEST_ANON_KEY?.trim();
const isConfigured = Boolean(testUrl && anonKey);

test("a rapid second submission returns RATE_LIMITED", {
  skip: !isConfigured
    ? "Set SUPABASE_TEST_URL and SUPABASE_TEST_ANON_KEY for a disposable migrated Supabase project."
    : false,
}, async () => {
  const client = createClient(testUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  let userId;
  let profileSaved = false;

  try {
    const { data: authData, error: authError } = await client.auth.signInAnonymously();
    assert.ifError(authError);
    userId = authData.user?.id;
    assert.ok(userId, "Anonymous sign-in must return a user id.");

    const { error: profileError } = await client.from("profiles").insert({
      user_id: userId,
      display_name: null,
      age_band: "16-17",
    });
    assert.ifError(profileError);
    profileSaved = true;

    const answers = MOCK_ASSESSMENT.questions.map(({ id }) => ({ questionId: id, value: 3 }));
    const submission = {
      p_assessment_id: MOCK_ASSESSMENT.id,
      p_assessment_version: MOCK_ASSESSMENT.version,
      p_answers: answers,
    };

    const first = await client.rpc("submit_assessment", submission);
    assert.ifError(first.error);
    assert.equal(typeof first.data, "string");

    const second = await client.rpc("submit_assessment", submission);
    assert.ok(second.error, "A second submission inside the cooldown must be rejected.");
    assert.match(second.error.message, /RATE_LIMITED/);
    assert.deepEqual(toServiceError(new Error(second.error.message)), {
      code: "RATE_LIMITED",
      message: "Please wait a little before submitting again.",
    });
  } finally {
    if (userId && profileSaved) {
      const { error } = await client.from("profiles").delete().eq("user_id", userId);
      assert.ifError(error);
    }
    await client.auth.signOut();
  }
});
