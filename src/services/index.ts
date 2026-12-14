export {
  deleteMyData,
  ensureSession,
  getActiveAssessment,
  getLatestResult,
  getProfile,
  isMockMode,
  listResults,
  saveProfile,
  submitAssessment,
} from "./assessment.ts";
export { recommendCategories, scoreAssessmentAnswers } from "./scoring.ts";
export type { CategoryMatches } from "./scoring.ts";
export { getDiscoverCategories } from "./discoverCategories.ts";
