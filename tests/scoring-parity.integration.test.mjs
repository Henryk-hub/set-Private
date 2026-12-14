import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { MOCK_ASSESSMENT } from "../src/services/mockAssessment.ts";
import { scoreAssessmentAnswers } from "../src/services/scoring.ts";

const testUrl = process.env.SUPABASE_TEST_URL?.trim();
const anonKey = process.env.SUPABASE_TEST_ANON_KEY?.trim();
const isConfigured = Boolean(testUrl && anonKey);

test("submit_assessment scores match TypeScript including half-point rounding", {
  skip: !isConfigured
    ? "Set SUPABASE_TEST_URL and SUPABASE_TEST_ANON_KEY for a disposable migrated Supabase project."
    : false,
}, async () => {
  const client = createClient(testUrl!, anonKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  let userId: string | undefined;
  let profileSaved = false;

  try {
    const { data: authData, error: authError } = await client.auth.signInAnonymously();
    assert.ifError(authError);
    userId = authData.user?.id;
    assert.ok(userId, "Anonymous sign-in must return a user id.");

    const { error: profileError } = await client.from("profiles").upsert({
      user_id: userId,
      display_name: null,
      age_band: "16-17",
    }, { onConflict: "user_id" });
    assert.ifError(profileError);
    profileSaved = true;

    const { data: activeAssessment, error: assessmentError } = await client
      .from("assessments")
      .select("id,version,assessment_questions(id,question_order,dimension)")
      .eq("is_active", true)
      .single();
    assert.ifError(assessmentError);
    assert.equal(activeAssessment.id, MOCK_ASSESSMENT.id);
    assert.equal(activeAssessment.version, MOCK_ASSESSMENT.version);

    const databaseQuestions = [...activeAssessment.assessment_questions]
      .sort((left, right) => left.question_order - right.question_order)
      .map(({ id, question_order, dimension }) => ({
        id,
        order: question_order,
        dimension,
      }));
    assert.deepEqual(
      databaseQuestions,
      MOCK_ASSESSMENT.questions.map(({ id, order, dimension }) => ({ id, order, dimension })),
      "The test must score the seeded database assessment represented by the canonical mock fixture.",
    );

    const desiredByDimension: Record<string, number[]> = {
      realistic: [1, 2],       // 12.5 rounds to 13
      investigative: [3, 4],   // 62.5 rounds to 63
      artistic: [4, 5],        // 87.5 rounds to 88
      social: [3, 3],
      enterprising: [2, 3],
      conventional: [2, 2],
    };
    const positions = new Map<string, number>();
    const answers = MOCK_ASSESSMENT.questions.map(({ id, dimension }) => {
      const position = positions.get(dimension) ?? 0;
      positions.set(dimension, position + 1);
      const value = desiredByDimension[dimension]?.[position];
      assert.ok(value, `No parity fixture value for ${dimension} question ${id}.`);
      return { questionId: id, value };
    });

    const expected = scoreAssessmentAnswers(MOCK_ASSESSMENT, answers);
    const expectedScores = Object.fromEntries(
      expected.scores.map(({ dimension, score }) => [dimension, score]),
    );
    assert.equal(expectedScores.realistic, 13);
    assert.equal(expectedScores.investigative, 63);
    assert.equal(expectedScores.artistic, 88);

    const { data: resultId, error: submitError } = await client.rpc("submit_assessment", {
      p_assessment_id: MOCK_ASSESSMENT.id,
      p_assessment_version: MOCK_ASSESSMENT.version,
      p_answers: answers,
    });
    assert.ifError(submitError);
    assert.equal(typeof resultId, "string");

    const { data: databaseRows, error: scoresError } = await client
      .from("result_dimension_scores")
      .select("dimension,score")
      .eq("result_id", resultId);
    assert.ifError(scoresError);
    assert.equal(databaseRows.length, 6);

    const databaseScores = Object.fromEntries(
      databaseRows.map(({ dimension, score }) => [dimension, score]),
    );
    assert.deepEqual(databaseScores, expectedScores);
  } finally {
    if (userId && profileSaved) {
      const { error: cleanupError } = await client.from("profiles").delete().eq("user_id", userId);
      assert.ifError(cleanupError);
    }
    await client.auth.signOut();
  }
});
