\# API Contract: Interest Discovery Assessment (v0.1)



\*\*Owner:\*\* Claude (Lead Developer), `docs/`

\*\*Implementer:\*\* Codex (Backend), `src/services`, `src/types`, `supabase/`

\*\*Consumer:\*\* Frontend, `src/pages`, `src/components`



This contract defines what the frontend needs and what the backend must provide for LanHub's first feature. The frontend talks to the backend \*\*only\*\* through the service functions below. It never imports from `supabase/`, and it never imports the mock data directly.



\## 1. Principles



1\. \*\*Minimum data from teenagers.\*\* Collect only what the assessment needs to work and to save results (see section 2).

2\. \*\*Services decide the data source.\*\* If Supabase env vars are missing, services return sample data (section 6) with the same types and the same behavior. The frontend must not know which source is active.

3\. \*\*No thrown errors across the boundary.\*\* Every service function returns `ServiceResult<T>` (section 3).

4\. \*\*Types live in `src/types/assessment.ts`\*\* (Codex owns the file). The types below are the contract. Codex must not change them without updating this document.



\## 2. Data collected (minimum)



| Field | Why it's needed | Notes |

|---|---|---|

| `id` | Link results to the same person | Supabase anonymous or authenticated user id. Never shown. |

| `displayName` | Friendly greeting in the UI | Optional. A nickname. Real names are \*\*not\*\* requested. 1 to 24 chars. |

| `ageBand` | Choose age-appropriate wording and next steps | A band, not a date of birth: `"13-15"`, `"16-17"`, `"18-19"`. |

| `answers` | The assessment itself | Integer 1 to 5 per question. |



\*\*Not collected:\*\* email (unless the platform needs account login, see assumptions), phone, exact birthdate, home address or location, school name, photo, free-text answers.



\*\*User control:\*\* the user can delete all of their data with `deleteMyData()`.



\## 3. Shared types



```ts

// src/types/assessment.ts



export type AgeBand = "13-15" | "16-17" | "18-19";



/\*\* Holland / RIASEC interest dimensions. Order here is the tie-break order. \*/

export type InterestDimension =

&#x20; | "realistic"

&#x20; | "investigative"

&#x20; | "artistic"

&#x20; | "social"

&#x20; | "enterprising"

&#x20; | "conventional";



export const INTEREST\_DIMENSIONS: readonly InterestDimension\[] = \[

&#x20; "realistic",

&#x20; "investigative",

&#x20; "artistic",

&#x20; "social",

&#x20; "enterprising",

&#x20; "conventional",

] as const;



/\*\* 1 = Strongly dislike ... 5 = Strongly like \*/

export type LikertValue = 1 | 2 | 3 | 4 | 5;



export interface Profile {

&#x20; id: string;

&#x20; displayName: string | null;

&#x20; ageBand: AgeBand;

&#x20; createdAt: string; // ISO 8601

}



export interface ProfileInput {

&#x20; displayName?: string | null; // 1-24 chars after trim, if provided

&#x20; ageBand: AgeBand;

}



export interface AssessmentQuestion {

&#x20; id: string;

&#x20; order: number; // 1-based, unique within assessment

&#x20; prompt: string; // e.g. "Building or fixing things with my hands"

&#x20; dimension: InterestDimension;

}



export interface Assessment {

&#x20; id: string;

&#x20; version: number; // increments when questions change

&#x20; title: string;

&#x20; description: string;

&#x20; scaleLabels: Record<LikertValue, string>;

&#x20; questions: AssessmentQuestion\[]; // sorted by order

}



export interface AnswerInput {

&#x20; questionId: string;

&#x20; value: LikertValue;

}



export interface SubmitAssessmentInput {

&#x20; assessmentId: string;

&#x20; assessmentVersion: number;

&#x20; answers: AnswerInput\[]; // must contain exactly one answer per question

}



export interface DimensionScore {

&#x20; dimension: InterestDimension;

&#x20; score: number; // integer 0-100

&#x20; label: string; // display name, e.g. "Hands-on Builder"

&#x20; description: string; // 1-2 sentences, teen-friendly

}



export interface AssessmentResult {

&#x20; id: string;

&#x20; assessmentId: string;

&#x20; assessmentVersion: number;

&#x20; completedAt: string; // ISO 8601

&#x20; scores: DimensionScore\[]; // always 6 items, sorted by score desc

&#x20; topDimensions: \[InterestDimension, InterestDimension, InterestDimension];

}



export type ServiceErrorCode =

&#x20; | "UNAUTHENTICATED"

&#x20; | "PROFILE\_REQUIRED"

&#x20; | "VALIDATION\_FAILED"

&#x20; | "ASSESSMENT\_INCOMPLETE"

&#x20; | "ASSESSMENT\_VERSION\_MISMATCH"

&#x20; | "NOT\_FOUND"

&#x20; | "RATE\_LIMITED"

&#x20; | "NETWORK"

&#x20; | "UNKNOWN";



export interface ServiceError {

&#x20; code: ServiceErrorCode;

&#x20; message: string; // safe to show to a teenager: plain, kind, no internals

&#x20; fieldErrors?: Record<string, string>; // for VALIDATION\_FAILED, keyed by field name

}



export type ServiceResult<T> =

&#x20; | { ok: true; data: T }

&#x20; | { ok: false; error: ServiceError };

```



\## 4. Service functions



All live in `src/services/assessment.ts` (or split by Codex, but re-exported from `src/services/index.ts`). All are `async`.



```ts

// Session \& profile

export function ensureSession(): Promise<ServiceResult<{ userId: string }>>;

export function getProfile(): Promise<ServiceResult<Profile | null>>;

export function saveProfile(input: ProfileInput): Promise<ServiceResult<Profile>>;



// Assessment

export function getActiveAssessment(): Promise<ServiceResult<Assessment>>;

export function submitAssessment(

&#x20; input: SubmitAssessmentInput

): Promise<ServiceResult<AssessmentResult>>;



// Results

export function getLatestResult(): Promise<ServiceResult<AssessmentResult | null>>;

export function listResults(): Promise<ServiceResult<AssessmentResult\[]>>; // newest first



// Privacy

export function deleteMyData(): Promise<ServiceResult<{ deleted: true }>>;

```



\### Behavior notes



| Function | Behavior |

|---|---|

| `ensureSession` | Creates an anonymous session if none exists. Idempotent. Must be callable on app start. |

| `getProfile` | Returns `null` (not an error) if no profile exists yet. |

| `saveProfile` | Upsert. Trims `displayName`; empty string becomes `null`. |

| `getActiveAssessment` | Returns the single currently active assessment with questions sorted by `order`. |

| `submitAssessment` | Validates, scores (section 5), stores, returns the result. Retakes are allowed; each submit creates a new result. |

| `getLatestResult` | Returns `null` if the user has never completed the assessment. |

| `listResults` | Empty array if none. |

| `deleteMyData` | Deletes profile, answers and results for the current user. After this, `getProfile()` returns `null`. |



\*\*Answers are submitted once, at the end.\*\* The frontend keeps in-progress answers in component state, so there is no draft-saving service in v0.1. Half-finished answers are never stored.



\## 5. Scoring (deterministic, so the mock matches the backend)



For each dimension:



1\. Take the answers whose question belongs to that dimension.

2\. `avg = sum(values) / count`

3\. `score = Math.round(((avg - 1) / 4) \* 100)`, giving an integer from 0 to 100.



Sort scores descending. Ties are broken by the order of `INTEREST\_DIMENSIONS`. `topDimensions` is the first three after sorting. `label` and `description` come from the lookup table in section 7.3.



\## 6. Error cases



| Situation | Function(s) | `code` | Frontend behavior |

|---|---|---|---|

| No session and one can't be created | all | `UNAUTHENTICATED` | Show "Let's get you set up again" with a retry button |

| Assessment submitted before a profile exists | `submitAssessment` | `PROFILE\_REQUIRED` | Route to profile step |

| `displayName` over 24 chars, or `ageBand` not in the allowed set | `saveProfile` | `VALIDATION\_FAILED` + `fieldErrors` | Inline field messages |

| Unknown `questionId`, duplicate `questionId`, or value not 1 to 5 | `submitAssessment` | `VALIDATION\_FAILED` | Generic "something went wrong" with retry, plus log |

| Fewer or more answers than questions | `submitAssessment` | `ASSESSMENT\_INCOMPLETE` | Scroll to the first unanswered question |

| `assessmentVersion` is not the active version | `submitAssessment` | `ASSESSMENT\_VERSION\_MISMATCH` | Reload the assessment and ask the user to restart |

| No active assessment configured | `getActiveAssessment` | `NOT\_FOUND` | Friendly "Check back soon" empty state |

| Too many submits in a short time | `submitAssessment` | `RATE\_LIMITED` | "Take a short break and try again in a minute" |

| Offline or request failure | all | `NETWORK` | Offline banner, retry button, answers kept in state |

| Anything else | all | `UNKNOWN` | Generic retry |



Rules for Codex:

\- `message` must be safe to show a teenager: no stack traces, SQL, ids or table names.

\- The backend must never trust the client for scores. Scores are always computed server-side (or in the mock service), never accepted as input.

\- Supabase RLS must restrict every row to its owner (`auth.uid() = user\_id`). No cross-user reads.



\## 7. Sample data (used when Supabase isn't configured)



\*\*Activation rule:\*\* if `VITE\_SUPABASE\_URL` or `VITE\_SUPABASE\_ANON\_KEY` is missing or empty, every service in section 4 runs in \*\*mock mode\*\*.



\*\*Mock mode requirements\*\* (Codex implements in `src/services/mock/`):

\- Same function signatures, same `ServiceResult` shapes, same validation and error codes as real mode.

\- State is kept in memory, optionally persisted to `localStorage` under the key `lanhub:mock:v1`. `deleteMyData()` clears it.

\- Add an artificial delay of 150 to 300 ms so loading states can be tested.

\- The sample user id is `"mock-user-1"`.

\- The frontend may show a small "Demo mode" badge when `isMockMode()` returns true. Codex also exports: `export function isMockMode(): boolean;`



\### 7.1 Sample assessment



```json

{

&#x20; "id": "assess-interests-v1",

&#x20; "version": 1,

&#x20; "title": "What are you into?",

&#x20; "description": "There are no right or wrong answers. Tell us how much you'd enjoy each activity.",

&#x20; "scaleLabels": {

&#x20;   "1": "Not for me",

&#x20;   "2": "Probably not",

&#x20;   "3": "Not sure",

&#x20;   "4": "Sounds good",

&#x20;   "5": "Love it"

&#x20; },

&#x20; "questions": \[

&#x20;   { "id": "q01", "order": 1,  "dimension": "realistic",     "prompt": "Building or fixing things with my hands" },

&#x20;   { "id": "q02", "order": 2,  "dimension": "investigative", "prompt": "Figuring out how something works" },

&#x20;   { "id": "q03", "order": 3,  "dimension": "artistic",      "prompt": "Drawing, designing or making music" },

&#x20;   { "id": "q04", "order": 4,  "dimension": "social",        "prompt": "Helping a friend work through a problem" },

&#x20;   { "id": "q05", "order": 5,  "dimension": "enterprising",  "prompt": "Starting a small business or project" },

&#x20;   { "id": "q06", "order": 6,  "dimension": "conventional",  "prompt": "Organizing information so it's neat and easy to find" },

&#x20;   { "id": "q07", "order": 7,  "dimension": "realistic",     "prompt": "Working outdoors or with tools and machines" },

&#x20;   { "id": "q08", "order": 8,  "dimension": "investigative", "prompt": "Solving puzzles or science questions" },

&#x20;   { "id": "q09", "order": 9,  "dimension": "artistic",      "prompt": "Writing stories or creating videos" },

&#x20;   { "id": "q10", "order": 10, "dimension": "social",        "prompt": "Teaching or coaching other people" },

&#x20;   { "id": "q11", "order": 11, "dimension": "enterprising",  "prompt": "Convincing others to join an idea I believe in" },

&#x20;   { "id": "q12", "order": 12, "dimension": "conventional",  "prompt": "Keeping track of plans, numbers or schedules" }

&#x20; ]

}

```



\### 7.2 Sample profile and result



```json

{

&#x20; "profile": {

&#x20;   "id": "mock-user-1",

&#x20;   "displayName": "Sam",

&#x20;   "ageBand": "16-17",

&#x20;   "createdAt": "2026-12-14T09:00:00.000Z"

&#x20; },

&#x20; "result": {

&#x20;   "id": "result-mock-1",

&#x20;   "assessmentId": "assess-interests-v1",

&#x20;   "assessmentVersion": 1,

&#x20;   "completedAt": "2026-12-14T09:05:00.000Z",

&#x20;   "topDimensions": \["artistic", "social", "investigative"],

&#x20;   "scores": \[

&#x20;     { "dimension": "artistic",      "score": 100, "label": "Creative Maker",    "description": "You like turning ideas into something people can see, hear or read." },

&#x20;     { "dimension": "social",        "score": 88,  "label": "People Helper",     "description": "You enjoy supporting, teaching and working with others." },

&#x20;     { "dimension": "investigative", "score": 75,  "label": "Curious Thinker",   "description": "You like asking why and digging into how things work." },

&#x20;     { "dimension": "enterprising",  "score": 50,  "label": "Idea Starter",      "description": "You like leading, pitching and getting projects going." },

&#x20;     { "dimension": "conventional",  "score": 38,  "label": "Organizer",         "description": "You like order, clear plans and getting the details right." },

&#x20;     { "dimension": "realistic",     "score": 25,  "label": "Hands-on Builder",  "description": "You like practical work: tools, machines, outdoors." }

&#x20;   ]

&#x20; }

}

```



The sample answers that produce this result (for tests):



```json

\[

&#x20; { "questionId": "q01", "value": 2 }, { "questionId": "q02", "value": 4 },

&#x20; { "questionId": "q03", "value": 5 }, { "questionId": "q04", "value": 5 },

&#x20; { "questionId": "q05", "value": 3 }, { "questionId": "q06", "value": 2 },

&#x20; { "questionId": "q07", "value": 1 }, { "questionId": "q08", "value": 5 },

&#x20; { "questionId": "q09", "value": 5 }, { "questionId": "q10", "value": 4 },

&#x20; { "questionId": "q11", "value": 3 }, { "questionId": "q12", "value": 3 }

]

```



\### 7.3 Dimension labels and descriptions



| Dimension | Label | Description |

|---|---|---|

| realistic | Hands-on Builder | You like practical work: tools, machines, outdoors. |

| investigative | Curious Thinker | You like asking why and digging into how things work. |

| artistic | Creative Maker | You like turning ideas into something people can see, hear or read. |

| social | People Helper | You enjoy supporting, teaching and working with others. |

| enterprising | Idea Starter | You like leading, pitching and getting projects going. |

| conventional | Organizer | You like order, clear plans and getting the details right. |



\## 8. Frontend usage (for reference)



Suggested flow, owned by Claude:



1\. App start: `ensureSession()`, then `getProfile()`.

2\. If the profile is `null`: profile step (`saveProfile`).

3\. `getActiveAssessment()`: one question per screen; answers kept in state.

4\. `submitAssessment()`: result page. Revisit later with `getLatestResult()`.

5\. Settings: "Delete my data" calls `deleteMyData()` behind a confirmation.



\## 9. Change process



\- Claude edits this file. Codex requests changes by leaving a note in `docs/research/` or in the task thread. Codex does not edit `docs/api-contract.md`.

\- Any breaking type change bumps the version at the top of this file.



\## 10. Assumptions



1\. "LanHub" is a platform for teenagers (13 to 19), and this is its first feature. The product name and audience come from your message.

2\. The assessment uses the RIASEC (Holland) model with 6 dimensions and 12 sample questions (2 per dimension). The real question count can grow; scoring works for any number of questions per dimension.

3\. Likert 1 to 5 is the only question type in v0.1. No free-text answers.

4\. Supabase anonymous sign-in is available, so no email or password is needed to take the assessment. If you want accounts, `ensureSession` can be swapped for a login flow, and an email field would then be added and justified.

5\. Age is collected as a band only. Teens under 16 may need parental consent depending on the jurisdiction (for example Kenya's Data Protection Act, GDPR, COPPA). This needs a legal review before launch. The contract does not implement a consent flow.

6\. A teen can retake the assessment, and all past results are kept until `deleteMyData()` is called.

7\. Scoring happens in the service layer (server-side in real mode), not in React components.

8\. The service files are TypeScript under `src/services`, and the env var names follow Vite (`VITE\_SUPABASE\_URL`, `VITE\_SUPABASE\_ANON\_KEY`).

9\. The sample scores in 7.2 were computed by hand from the sample answers using the section 5 formula (for example, artistic is (5+5)/2, which gives 100). Codex should verify them in a unit test.

10\. Career or course recommendations are out of scope for v0.1. Results only show interest scores.s

