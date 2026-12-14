import { AssessmentResultSchema, AssessmentSchema, ProfileInputSchema, ProfileSchema, SubmitAssessmentInputSchema } from "../types/assessment.ts";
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

export const MOCK_STATE_STORAGE_KEY = "lanhub:mock:v1";

interface PersistedMockState {
  profile: Profile | null;
  results: AssessmentResult[];
  nextResultId: number;
}

const emptyMockState = (): PersistedMockState => ({
  profile: null,
  results: [],
  nextResultId: 1,
});

function getMockStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

function loadMockState(): PersistedMockState {
  const storage = getMockStorage();
  if (!storage) return emptyMockState();

  try {
    const raw = storage.getItem(MOCK_STATE_STORAGE_KEY);
    if (!raw) return emptyMockState();

    const parsed = JSON.parse(raw) as Partial<PersistedMockState>;
    const profile = parsed.profile === null
      ? null
      : ProfileSchema.parse(parsed.profile);
    if (!Array.isArray(parsed.results) || !Number.isSafeInteger(parsed.nextResultId) || parsed.nextResultId! < 1) {
      return emptyMockState();
    }
    const results = parsed.results.map((result) => AssessmentResultSchema.parse(result));

    return { profile, results, nextResultId: parsed.nextResultId! };
  } catch {
    return emptyMockState();
  }
}

function persistMockState(): void {
  const storage = getMockStorage();
  if (!storage) return;

  try {
    storage.setItem(MOCK_STATE_STORAGE_KEY, JSON.stringify({ profile, results, nextResultId }));
  } catch {
    // Mock mode remains usable for the current page when browser storage is unavailable.
  }
}

function clearMockStorage(): void {
  const storage = getMockStorage();
  if (!storage) return;

  try {
    storage.removeItem(MOCK_STATE_STORAGE_KEY);
  } catch {
    // In-memory mock state is still cleared when browser storage is unavailable.
  }
}

const MOCK_USER_ID = "mock-user-1";
const restoredMockState = loadMockState();
let profile: Profile | null = restoredMockState.profile;
let results: AssessmentResult[] = restoredMockState.results;
let nextResultId = restoredMockState.nextResultId;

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
    persistMockState();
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
    persistMockState();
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
    nextResultId = 1;
    clearMockStorage();
    return { deleted: true };
  },
};

export function resetMockAssessmentForTests(): void {
  profile = null;
  results = [];
  nextResultId = 1;
  clearMockStorage();
}

/** Test-only helper to simulate a new page load without clearing browser storage. */
export function reloadMockAssessmentFromStorageForTests(): void {
  const restored = loadMockState();
  profile = restored.profile;
  results = restored.results;
  nextResultId = restored.nextResultId;
}

