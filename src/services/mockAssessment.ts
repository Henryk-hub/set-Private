import { AssessmentSchema, ProfileInputSchema, SubmitAssessmentInputSchema } from "../types/assessment.ts";
import type {
  Assessment,
  AssessmentResult,
  Profile,
  ProfileInput,
  SubmitAssessmentInput,
} from "../types/assessment.ts";
import { ServiceFault } from "./serviceResult.ts";
import { scoreAssessmentAnswers } from "./scoring.ts";

export const MOCK_ASSESSMENT: Assessment = AssessmentSchema.parse({
  id: "assess-interests-v1",
  version: 1,
  title: "What are you into?",
  description: "There are no right or wrong answers. Tell us how much you'd enjoy each activity.",
  scaleLabels: {
    1: "Not for me",
    2: "Probably not",
    3: "Not sure",
    4: "Sounds good",
    5: "Love it",
  },
  questions: [
    { id: "q01", order: 1, dimension: "realistic", prompt: "Building or fixing things with my hands" },
    { id: "q02", order: 2, dimension: "investigative", prompt: "Figuring out how something works" },
    { id: "q03", order: 3, dimension: "artistic", prompt: "Drawing, designing or making music" },
    { id: "q04", order: 4, dimension: "social", prompt: "Helping a friend work through a problem" },
    { id: "q05", order: 5, dimension: "enterprising", prompt: "Starting a small business or project" },
    { id: "q06", order: 6, dimension: "conventional", prompt: "Organizing information so it's neat and easy to find" },
    { id: "q07", order: 7, dimension: "realistic", prompt: "Working outdoors or with tools and machines" },
    { id: "q08", order: 8, dimension: "investigative", prompt: "Solving puzzles or science questions" },
    { id: "q09", order: 9, dimension: "artistic", prompt: "Writing stories or creating videos" },
    { id: "q10", order: 10, dimension: "social", prompt: "Teaching or coaching other people" },
    { id: "q11", order: 11, dimension: "enterprising", prompt: "Convincing others to join an idea I believe in" },
    { id: "q12", order: 12, dimension: "conventional", prompt: "Keeping track of plans, numbers or schedules" },
  ],
});

const MOCK_USER_ID = "mock-user-1";
let profile: Profile | null = null;
let results: AssessmentResult[] = [];
let nextResultId = 1;

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 150));

export const mockAssessmentService = {
  async ensureSession(): Promise<{ userId: string }> {
    await delay();
    return { userId: MOCK_USER_ID };
  },

  async getProfile(): Promise<Profile | null> {
    await delay();
    return profile;
  },

  async saveProfile(input: ProfileInput): Promise<Profile> {
    await delay();
    const parsed = ProfileInputSchema.parse(input);
    profile = {
      id: MOCK_USER_ID,
      displayName: parsed.displayName ?? null,
      ageBand: parsed.ageBand,
      createdAt: profile?.createdAt ?? new Date().toISOString(),
    };
    return profile;
  },

  async getActiveAssessment(): Promise<Assessment> {
    await delay();
    return MOCK_ASSESSMENT;
  },

  async submitAssessment(input: SubmitAssessmentInput): Promise<AssessmentResult> {
    await delay();
    const parsed = SubmitAssessmentInputSchema.parse(input);
    if (!profile) throw new ServiceFault("PROFILE_REQUIRED", "Please finish your profile before starting.");
    if (parsed.assessmentId !== MOCK_ASSESSMENT.id || parsed.assessmentVersion !== MOCK_ASSESSMENT.version) {
      throw new ServiceFault("ASSESSMENT_VERSION_MISMATCH", "This assessment has changed. Reload it and try again.");
    }

    const questions = MOCK_ASSESSMENT.questions;
    const expectedIds = new Set(questions.map(({ id }) => id));
    if (parsed.answers.length !== questions.length) {
      throw new ServiceFault("ASSESSMENT_INCOMPLETE", "Please answer every question before submitting.");
    }
    if (parsed.answers.some(({ questionId }) => !expectedIds.has(questionId))) {
      throw new ServiceFault("VALIDATION_FAILED", "Please check your answers and try again.");
    }

    const { scores, topDimensions } = scoreAssessmentAnswers(MOCK_ASSESSMENT, parsed.answers);

    const result: AssessmentResult = {
      id: `result-mock-${nextResultId++}`,
      assessmentId: parsed.assessmentId,
      assessmentVersion: parsed.assessmentVersion,
      completedAt: new Date().toISOString(),
      scores,
      topDimensions,
    };
    results = [result, ...results];
    return result;
  },

  async getLatestResult(): Promise<AssessmentResult | null> {
    await delay();
    return results[0] ?? null;
  },

  async listResults(): Promise<AssessmentResult[]> {
    await delay();
    return [...results];
  },

  async deleteMyData(): Promise<{ deleted: true }> {
    await delay();
    profile = null;
    results = [];
    return { deleted: true };
  },
};

export function resetMockAssessmentForTests(): void {
  profile = null;
  results = [];
  nextResultId = 1;
}

