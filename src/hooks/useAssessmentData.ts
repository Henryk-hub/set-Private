import { useCallback, useEffect, useState } from "react";
import type {
  Assessment,
  AssessmentResult,
  Profile,
  ProfileInput,
  ServiceError,
  SubmitAssessmentInput,
} from "../types/assessment.ts";
import {
  deleteMyData as deleteMyDataService,
  ensureSession,
  getActiveAssessment,
  getLatestResult,
  getProfile,
  listResults,
  saveProfile as saveProfileService,
  submitAssessment as submitAssessmentService,
} from "../services/assessment.ts";

export interface AssessmentDataState {
  userId: string | null;
  profile: Profile | null;
  assessment: Assessment | null;
  result: AssessmentResult | null;
  loading: boolean;
  error: ServiceError | null;
  refresh: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<boolean>;
  submitAssessment: (input: SubmitAssessmentInput) => Promise<boolean>;
  deleteMyData: () => Promise<boolean>;
}

/** Loads the anonymous session, profile and active assessment for a screen. */
export function useAssessmentData(): AssessmentDataState {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ServiceError | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const session = await ensureSession();
    if (!session.ok) {
      setError(session.error);
      setLoading(false);
      return;
    }
    setUserId(session.data.userId);

    const [profileResponse, assessmentResponse, resultResponse] = await Promise.all([
      getProfile(),
      getActiveAssessment(),
      getLatestResult(),
    ]);
    if (profileResponse.ok) setProfile(profileResponse.data);
    if (assessmentResponse.ok) setAssessment(assessmentResponse.data);
    if (resultResponse.ok) setResult(resultResponse.data);
    const firstError = [profileResponse, assessmentResponse, resultResponse].find((response) => !response.ok);
    if (firstError && !firstError.ok) setError(firstError.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  const saveProfile = useCallback(async (input: ProfileInput) => {
    const response = await saveProfileService(input);
    if (!response.ok) { setError(response.error); return false; }
    setProfile(response.data);
    setError(null);
    return true;
  }, []);

  const submitAssessment = useCallback(async (input: SubmitAssessmentInput) => {
    const response = await submitAssessmentService(input);
    if (!response.ok) { setError(response.error); return false; }
    setResult(response.data);
    setError(null);
    return true;
  }, []);

  const deleteMyData = useCallback(async () => {
    const response = await deleteMyDataService();
    if (!response.ok) { setError(response.error); return false; }
    setProfile(null);
    setResult(null);
    setError(null);
    return true;
  }, []);

  return { userId, profile, assessment, result, loading, error, refresh, saveProfile, submitAssessment, deleteMyData };
}

export interface AssessmentResultsState {
  latestResult: AssessmentResult | null;
  results: AssessmentResult[];
  loading: boolean;
  error: ServiceError | null;
  refresh: () => Promise<void>;
}

/** Loads saved results independently for a results/history screen. */
export function useAssessmentResults(): AssessmentResultsState {
  const [latestResult, setLatestResult] = useState<AssessmentResult | null>(null);
  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ServiceError | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [latest, all] = await Promise.all([getLatestResult(), listResults()]);
    if (latest.ok) setLatestResult(latest.data);
    if (all.ok) setResults(all.data);
    if (!latest.ok) setError(latest.error);
    else if (!all.ok) setError(all.error);
    else setError(null);
    setLoading(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  return { latestResult, results, loading, error, refresh };
}

