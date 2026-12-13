import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AssessmentResultSchema,
  AssessmentSchema,
  INTEREST_DIMENSIONS,
  ProfileSchema,
  type Assessment,
  type AssessmentResult,
  type Profile,
  type ProfileInput,
  type SubmitAssessmentInput,
} from "../types/assessment.ts";
import { getSupabaseClient } from "./supabaseClient.ts";
import { ServiceFault } from "./serviceResult.ts";

type Client = SupabaseClient<any>;
type QuestionRow = {
  id: string;
  question_order: number;
  prompt: string;
  dimension: string;
};
type AssessmentRow = {
  id: string;
  version: number;
  title: string;
  description: string;
  scale_labels: Record<string, string>;
  assessment_questions: QuestionRow[];
};
type ResultRow = {
  id: string;
  assessment_id: string;
  assessment_version: number;
  completed_at: string;
  result_dimension_scores: Array<{
    dimension: string;
    score: number;
    interest_dimensions: { label: string; description: string } | { label: string; description: string }[];
  }>;
};

function assertNoError(error: { message: string; code?: string } | null): void {
  if (!error) return;
  if (error.code === "42501") throw new ServiceFault("UNKNOWN", "We could not complete that request.");
  throw new Error(error.message);
}

async function currentUserId(client: Client): Promise<string> {
  const { data, error } = await client.auth.getSession();
  assertNoError(error);
  if (data.session?.user.id) return data.session.user.id;

  const created = await client.auth.signInAnonymously();
  assertNoError(created.error);
  const userId = created.data.user?.id;
  if (!userId) throw new ServiceFault("UNAUTHENTICATED", "Your session could not be started. Please try again.");
  return userId;
}

function mapAssessment(row: AssessmentRow): Assessment {
  const questions = (row.assessment_questions ?? [])
    .map(({ id, question_order, prompt, dimension }) => ({ id, order: question_order, prompt, dimension }))
    .sort((left, right) => left.order - right.order);

  return AssessmentSchema.parse({
    id: row.id,
    version: row.version,
    title: row.title,
    description: row.description,
    scaleLabels: row.scale_labels,
    questions,
  });
}

function mapResult(row: ResultRow): AssessmentResult {
  const scores = (row.result_dimension_scores ?? [])
    .map((entry) => {
      const dimensionRow = Array.isArray(entry.interest_dimensions)
        ? entry.interest_dimensions[0]
        : entry.interest_dimensions;
      if (!dimensionRow) throw new Error("Missing assessment dimension details.");
      return {
        dimension: entry.dimension,
        score: entry.score,
        label: dimensionRow.label,
        description: dimensionRow.description,
      };
    })
    .sort((left, right) => right.score - left.score ||
      INTEREST_DIMENSIONS.indexOf(left.dimension as (typeof INTEREST_DIMENSIONS)[number]) -
      INTEREST_DIMENSIONS.indexOf(right.dimension as (typeof INTEREST_DIMENSIONS)[number]));

  return AssessmentResultSchema.parse({
    id: row.id,
    assessmentId: row.assessment_id,
    assessmentVersion: row.assessment_version,
    completedAt: row.completed_at,
    scores,
    topDimensions: scores.slice(0, 3).map(({ dimension }) => dimension),
  });
}

async function loadResultRows(client: Client, userId: string, resultId?: string): Promise<ResultRow[]> {
  let query = client
    .from("assessment_results")
    .select("id,assessment_id,assessment_version,completed_at,result_dimension_scores(dimension,score,interest_dimensions(label,description))")
    .eq("user_id", userId)
    .order("completed_at", { ascending: false });
  if (resultId) query = query.eq("id", resultId);
  const { data, error } = await query;
  assertNoError(error);
  return (data ?? []) as ResultRow[];
}

export const supabaseAssessmentService = {
  async ensureSession(): Promise<{ userId: string }> {
    const client = getSupabaseClient();
    return { userId: await currentUserId(client) };
  },

  async getProfile(): Promise<Profile | null> {
    const client = getSupabaseClient();
    const userId = await currentUserId(client);
    const { data, error } = await client.from("profiles")
      .select("user_id,display_name,age_band,created_at")
      .eq("user_id", userId)
      .maybeSingle();
    assertNoError(error);
    if (!data) return null;
    return ProfileSchema.parse({
      id: data.user_id,
      displayName: data.display_name,
      ageBand: data.age_band,
      createdAt: data.created_at,
    });
  },

  async saveProfile(input: ProfileInput): Promise<Profile> {
    const client = getSupabaseClient();
    const userId = await currentUserId(client);
    const { data, error } = await client.from("profiles").upsert({
      user_id: userId,
      display_name: input.displayName ?? null,
      age_band: input.ageBand,
    }, { onConflict: "user_id" })
      .select("user_id,display_name,age_band,created_at")
      .single();
    assertNoError(error);
    if (!data) throw new Error("Profile could not be loaded after saving.");
    return ProfileSchema.parse({
      id: data.user_id,
      displayName: data.display_name,
      ageBand: data.age_band,
      createdAt: data.created_at,
    });
  },

  async getActiveAssessment(): Promise<Assessment> {
    const client = getSupabaseClient();
    await currentUserId(client);
    const { data, error } = await client.from("assessments")
      .select("id,version,title,description,scale_labels,assessment_questions(id,question_order,prompt,dimension)")
      .eq("is_active", true)
      .maybeSingle();
    assertNoError(error);
    if (!data) throw new ServiceFault("NOT_FOUND", "There is no assessment available right now. Please check back soon.");
    return mapAssessment(data as AssessmentRow);
  },

  async submitAssessment(input: SubmitAssessmentInput): Promise<AssessmentResult> {
    const client = getSupabaseClient();
    const userId = await currentUserId(client);
    const { data: profile, error: profileError } = await client.from("profiles")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    assertNoError(profileError);
    if (!profile) throw new ServiceFault("PROFILE_REQUIRED", "Please finish your profile before starting.");

    const assessment = await this.getActiveAssessment();
    if (assessment.id !== input.assessmentId || assessment.version !== input.assessmentVersion) {
      throw new ServiceFault("ASSESSMENT_VERSION_MISMATCH", "This assessment has changed. Reload it and try again.");
    }
    const expectedIds = new Set(assessment.questions.map(({ id }) => id));
    if (input.answers.length !== assessment.questions.length) {
      throw new ServiceFault("ASSESSMENT_INCOMPLETE", "Please answer every question before submitting.");
    }
    if (input.answers.some(({ questionId }) => !expectedIds.has(questionId))) {
      throw new ServiceFault("VALIDATION_FAILED", "Please check your answers and try again.");
    }

    const { data: resultId, error } = await client.rpc("submit_assessment", {
      p_assessment_id: input.assessmentId,
      p_assessment_version: input.assessmentVersion,
      p_answers: input.answers.map(({ questionId, value }) => ({ questionId, value })),
    });
    assertNoError(error);
    if (typeof resultId !== "string") throw new Error("Assessment submission did not return a result id.");

    const rows = await loadResultRows(client, userId, resultId);
    if (!rows[0]) throw new Error("Submitted result could not be loaded.");
    return mapResult(rows[0]);
  },

  async getLatestResult(): Promise<AssessmentResult | null> {
    const client = getSupabaseClient();
    const userId = await currentUserId(client);
    const rows = await loadResultRows(client, userId);
    return rows[0] ? mapResult(rows[0]) : null;
  },

  async listResults(): Promise<AssessmentResult[]> {
    const client = getSupabaseClient();
    const userId = await currentUserId(client);
    const rows = await loadResultRows(client, userId);
    return rows.map(mapResult);
  },

  async deleteMyData(): Promise<{ deleted: true }> {
    const client = getSupabaseClient();
    const userId = await currentUserId(client);
    const { error } = await client.from("profiles").delete().eq("user_id", userId);
    assertNoError(error);
    return { deleted: true };
  },
};

