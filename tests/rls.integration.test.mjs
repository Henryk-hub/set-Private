import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { MOCK_ASSESSMENT } from "../src/services/mockAssessment.ts";

const testUrl = process.env.SUPABASE_TEST_URL?.trim();
const anonKey = process.env.SUPABASE_TEST_ANON_KEY?.trim();
const isConfigured = Boolean(testUrl && anonKey);

test("RLS isolates two anonymous users and blocks browser writes to results and scores", {
  skip: !isConfigured
    ? "Set SUPABASE_TEST_URL and SUPABASE_TEST_ANON_KEY for a disposable migrated Supabase project."
    : false,
}, async () => {
  const options = {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  };
  const userA = createClient(testUrl, anonKey, options);
  const userB = createClient(testUrl, anonKey, options);
  let userAId;
  let userBId;
  let userAProfileSaved = false;
  let userBProfileSaved = false;

  try {
    const [authA, authB] = await Promise.all([
      userA.auth.signInAnonymously(),
      userB.auth.signInAnonymously(),
    ]);
    assert.ifError(authA.error);
    assert.ifError(authB.error);
    userAId = authA.data.user?.id;
    userBId = authB.data.user?.id;
    assert.ok(userAId && userBId && userAId !== userBId, "Two distinct anonymous users are required.");

    const [profileA, profileB] = await Promise.all([
      userA.from("profiles").insert({ user_id: userAId, display_name: "RLS A", age_band: "16-17" }),
      userB.from("profiles").insert({ user_id: userBId, display_name: "RLS B", age_band: "18-19" }),
    ]);
    assert.ifError(profileA.error);
    userAProfileSaved = true;
    assert.ifError(profileB.error);
    userBProfileSaved = true;

    const answers = MOCK_ASSESSMENT.questions.map(({ id }, index) => ({
      questionId: id,
      value: (index % 5) + 1,
    }));
    const { data: resultId, error: submitError } = await userA.rpc("submit_assessment", {
      p_assessment_id: MOCK_ASSESSMENT.id,
      p_assessment_version: MOCK_ASSESSMENT.version,
      p_answers: answers,
    });
    assert.ifError(submitError);
    assert.equal(typeof resultId, "string");

    const [resultA, answersA, scoresA] = await Promise.all([
      userA.from("assessment_results").select("id,user_id").eq("id", resultId).single(),
      userA.from("assessment_answers").select("question_id,value").eq("result_id", resultId),
      userA.from("result_dimension_scores").select("dimension,score").eq("result_id", resultId),
    ]);
    assert.ifError(resultA.error);
    assert.ifError(answersA.error);
    assert.ifError(scoresA.error);
    assert.equal(answersA.data.length, 12);
    assert.equal(scoresA.data.length, 6);

    const [hiddenProfile, hiddenResults, hiddenAnswers, hiddenScores] = await Promise.all([
      userB.from("profiles").select("user_id").eq("user_id", userAId),
      userB.from("assessment_results").select("id").eq("id", resultId),
      userB.from("assessment_answers").select("question_id").eq("result_id", resultId),
      userB.from("result_dimension_scores").select("dimension").eq("result_id", resultId),
    ]);
    for (const query of [hiddenProfile, hiddenResults, hiddenAnswers, hiddenScores]) {
      assert.ifError(query.error);
      assert.equal(query.data.length, 0, "User B must not read User A's rows.");
    }

    const profileTamper = await userB.from("profiles")
      .update({ display_name: "Changed by B" })
      .eq("user_id", userAId)
      .select("user_id");
    assert.ifError(profileTamper.error);
    assert.equal(profileTamper.data.length, 0);
    const profileDelete = await userB.from("profiles")
      .delete()
      .eq("user_id", userAId)
      .select("user_id");
    assert.ifError(profileDelete.error);
    assert.equal(profileDelete.data.length, 0);

    const protectedTargets = [
      {
        table: "assessment_answers",
        filter: (query) => query.eq("result_id", resultId),
        update: { value: 1 },
        count: answersA.data.length,
      },
      {
        table: "assessment_results",
        filter: (query) => query.eq("id", resultId),
        update: { assessment_version: MOCK_ASSESSMENT.version },
        count: 1,
      },
      {
        table: "result_dimension_scores",
        filter: (query) => query.eq("result_id", resultId),
        update: { score: 0 },
        count: scoresA.data.length,
      },
    ];

    for (const target of protectedTargets) {
      const update = await target.filter(userB.from(target.table).update(target.update)).select("*");
      assert.ok(update.error || update.data.length === 0, `B must not update A's ${target.table} rows.`);

      const deleted = await target.filter(userB.from(target.table).delete()).select("*");
      assert.ok(deleted.error || deleted.data.length === 0, `B must not delete A's ${target.table} rows.`);
    }

    const profileAfterAttack = await userA.from("profiles")
      .select("display_name")
      .eq("user_id", userAId)
      .single();
    assert.ifError(profileAfterAttack.error);
    assert.equal(profileAfterAttack.data.display_name, "RLS A");

    const [answersAfterAttack, resultsAfterAttack, scoresAfterAttack] = await Promise.all([
      userA.from("assessment_answers").select("question_id,value").eq("result_id", resultId),
      userA.from("assessment_results").select("id").eq("id", resultId),
      userA.from("result_dimension_scores").select("dimension,score").eq("result_id", resultId),
    ]);
    assert.ifError(answersAfterAttack.error);
    assert.ifError(resultsAfterAttack.error);
    assert.ifError(scoresAfterAttack.error);
    assert.equal(answersAfterAttack.data.length, answersA.data.length);
    assert.equal(resultsAfterAttack.data.length, 1);
    assert.equal(scoresAfterAttack.data.length, scoresA.data.length);

    const directResultInsert = await userB.from("assessment_results").insert({
      user_id: userBId,
      assessment_id: MOCK_ASSESSMENT.id,
      assessment_version: MOCK_ASSESSMENT.version,
    }).select("id");
    assert.ok(directResultInsert.error || directResultInsert.data.length === 0, "Browser role must not insert assessment results.");

    const directScoreInsert = await userB.from("result_dimension_scores").insert({
      result_id: resultId,
      user_id: userAId,
      dimension: "realistic",
      score: 99,
    }).select("result_id");
    assert.ok(directScoreInsert.error || directScoreInsert.data.length === 0, "Browser role must not insert result scores.");

    const { error: cascadeError } = await userA.from("profiles").delete().eq("user_id", userAId);
    assert.ifError(cascadeError);
    userAProfileSaved = false;

    const [cascadeResults, cascadeAnswers, cascadeScores] = await Promise.all([
      userA.from("assessment_results").select("id").eq("id", resultId),
      userA.from("assessment_answers").select("question_id").eq("result_id", resultId),
      userA.from("result_dimension_scores").select("dimension").eq("result_id", resultId),
    ]);
    assert.ifError(cascadeResults.error);
    assert.ifError(cascadeAnswers.error);
    assert.ifError(cascadeScores.error);
    assert.equal(cascadeResults.data.length, 0);
    assert.equal(cascadeAnswers.data.length, 0);
    assert.equal(cascadeScores.data.length, 0);
  } finally {
    if (userAId && userAProfileSaved) {
      const { error } = await userA.from("profiles").delete().eq("user_id", userAId);
      assert.ifError(error);
    }
    if (userBId && userBProfileSaved) {
      const { error } = await userB.from("profiles").delete().eq("user_id", userBId);
      assert.ifError(error);
    }
    await Promise.all([userA.auth.signOut(), userB.auth.signOut()]);
  }
});
