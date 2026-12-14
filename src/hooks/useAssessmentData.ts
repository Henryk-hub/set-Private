import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Assessment,
  AssessmentResult,
  Profile,
  ProfileInput,
  ServiceError,
  ServiceResult,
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
  isSubmitting: boolean;
  lastSubmitResult: ServiceResult<AssessmentResult> | null;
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmitResult, setLastSubmitResult] = useState<ServiceResult<AssessmentResult> | null>(null);
  const [error, setError] = useState<ServiceError | null>(null);
  const mounted = useRef(false);
  const activeSubmissions = useRef(0);

  const refresh = useCallback(async () => {
    if (!mounted.current) return;
    setLoading(true);
    setError(null);
    const session = await ensureSession();
    if (!mounted.current) return;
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
    if (!mounted.current) return;
    if (profileResponse.ok) setProfile(profileResponse.data);
    if (assessmentResponse.ok) setAssessment(assessmentResponse.data);
    if (resultResponse.ok) setResult(resultResponse.data);
    const firstError = [profileResponse, assessmentResponse, resultResponse].find((response) => !response.ok);
    if (firstError && !firstError.ok) setError(firstError.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    let effectActive = true;
    mounted.current = true;
    void Promise.resolve().then(() => {
      if (effectActive) void refresh();
    });
    return () => {
      effectActive = false;
      mounted.current = false;
    };
  }, [refresh]);

  const saveProfile = useCallback(async (input: ProfileInput) => {
    if (!mounted.current) return false;
    const response = await saveProfileService(input);
    if (!mounted.current) return false;
    if (!response.ok) { setError(response.error); return false; }
    setProfile(response.data);
    setError(null);
    return true;
  }, []);

  const submitAssessment = useCallback(async (input: SubmitAssessmentInput) => {
    if (!mounted.current) return false;
    activeSubmissions.current += 1;
    setIsSubmitting(true);
    setLastSubmitResult(null);
    try {
      const response = await submitAssessmentService(input);
      if (!mounted.current) return false;
      setLastSubmitResult(response);
      if (!response.ok) { setError(response.error); return false; }
      setResult(response.data);
      setError(null);
      return true;
    } finally {
      activeSubmissions.current -= 1;
      if (mounted.current) setIsSubmitting(activeSubmissions.current > 0);
    }
  }, []);

  const deleteMyData = useCallback(async () => {
    if (!mounted.current) return false;
    const response = await deleteMyDataService();
    if (!mounted.current) return false;
    if (!response.ok) { setError(response.error); return false; }
    setProfile(null);
    setResult(null);
    setError(null);
    return true;
  }, []);

  return {
    userId,
    profile,
    assessment,
    result,
    loading,
    isSubmitting,
    lastSubmitResult,
    error,
    refresh,
    saveProfile,
    submitAssessment,
    deleteMyData,
  };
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
  const mounted = useRef(false);

  const refresh = useCallback(async () => {
    if (!mounted.current) return;
    setLoading(true);
    const [latest, all] = await Promise.all([getLatestResult(), listResults()]);
    if (!mounted.current) return;
    if (latest.ok) setLatestResult(latest.data);
    if (all.ok) setResults(all.data);
    if (!latest.ok) setError(latest.error);
    else if (!all.ok) setError(all.error);
    else setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let effectActive = true;
    mounted.current = true;
    void Promise.resolve().then(() => {
      if (effectActive) void refresh();
    });
    return () => {
      effectActive = false;
      mounted.current = false;
    };
  }, [refresh]);

  return { latestResult, results, loading, error, refresh };
}
