begin;

-- Minimal, versioned assessment content and per-user assessment data.
-- The profile stores only the contract's nickname and broad age band; age_band
-- is not verified age or evidence of parental/guardian consent.

create table public.interest_dimensions (
  dimension text primary key
    check (dimension in (
      'realistic', 'investigative', 'artistic', 'social', 'enterprising', 'conventional'
    )),
  label text not null check (length(btrim(label)) > 0),
  description text not null check (length(btrim(description)) > 0),
  display_order integer not null unique check (display_order between 1 and 6)
);

insert into public.interest_dimensions (dimension, label, description, display_order)
values
  ('realistic', 'Hands-on Builder', 'You like practical work: tools, machines, outdoors.', 1),
  ('investigative', 'Curious Thinker', 'You like asking why and digging into how things work.', 2),
  ('artistic', 'Creative Maker', 'You like turning ideas into something people can see, hear or read.', 3),
  ('social', 'People Helper', 'You enjoy supporting, teaching and working with others.', 4),
  ('enterprising', 'Idea Starter', 'You like leading, pitching and getting projects going.', 5),
  ('conventional', 'Organizer', 'You like order, clear plans and getting the details right.', 6);

create table public.assessments (
  id text not null check (length(btrim(id)) > 0),
  version integer not null check (version > 0),
  title text not null check (length(btrim(title)) > 0),
  description text not null check (length(btrim(description)) > 0),
  scale_labels jsonb not null check (
    jsonb_typeof(scale_labels) = 'object'
    and scale_labels ?& array['1', '2', '3', '4', '5']
    and (scale_labels - array['1', '2', '3', '4', '5']) = '{}'::jsonb
    and jsonb_typeof(scale_labels -> '1') = 'string'
    and jsonb_typeof(scale_labels -> '2') = 'string'
    and jsonb_typeof(scale_labels -> '3') = 'string'
    and jsonb_typeof(scale_labels -> '4') = 'string'
    and jsonb_typeof(scale_labels -> '5') = 'string'
  ),
  is_active boolean not null default false,
  primary key (id, version)
);

create unique index assessments_only_one_active
  on public.assessments (is_active)
  where is_active;

create table public.assessment_questions (
  assessment_id text not null,
  assessment_version integer not null,
  id text not null check (length(btrim(id)) > 0),
  question_order integer not null check (question_order > 0),
  prompt text not null check (length(btrim(prompt)) > 0),
  dimension text not null references public.interest_dimensions (dimension),
  primary key (assessment_id, assessment_version, id),
  unique (assessment_id, assessment_version, question_order),
  foreign key (assessment_id, assessment_version)
    references public.assessments (id, version)
    on delete restrict
);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (
    display_name is null
    or (
      display_name = btrim(display_name)
      and char_length(display_name) between 1 and 24
    )
  ),
  age_band text not null check (age_band in ('13-15', '16-17', '18-19')),
  created_at timestamptz not null default now()
);

comment on column public.profiles.user_id is
  'Supabase Auth user id; maps to Profile.id in the API contract.';
comment on column public.profiles.age_band is
  'Broad band for age-appropriate wording only; not age verification or guardian-consent evidence.';

create table public.assessment_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  assessment_id text not null,
  assessment_version integer not null,
  completed_at timestamptz not null default now(),
  unique (id, user_id),
  unique (id, user_id, assessment_id, assessment_version),
  foreign key (assessment_id, assessment_version)
    references public.assessments (id, version)
    on delete restrict
);

create table public.assessment_answers (
  result_id uuid not null,
  user_id uuid not null,
  assessment_id text not null,
  assessment_version integer not null,
  question_id text not null,
  value smallint not null check (value between 1 and 5),
  primary key (result_id, question_id),
  foreign key (result_id, user_id, assessment_id, assessment_version)
    references public.assessment_results (id, user_id, assessment_id, assessment_version)
    on delete cascade,
  foreign key (assessment_id, assessment_version, question_id)
    references public.assessment_questions (assessment_id, assessment_version, id)
    on delete restrict
);

-- These rows are the contract's DimensionScore / interest recommendation data.
-- Labels and descriptions are joined from interest_dimensions to avoid copies.
create table public.result_dimension_scores (
  result_id uuid not null,
  user_id uuid not null,
  dimension text not null references public.interest_dimensions (dimension),
  score smallint not null check (score between 0 and 100),
  primary key (result_id, dimension),
  foreign key (result_id, user_id)
    references public.assessment_results (id, user_id)
    on delete cascade
);

-- Turn off inherited/default client grants for these tables, then grant only
-- the operations exposed by the contract. service_role is server-only and
-- bypasses RLS; no service key belongs in a browser or other public client.
grant usage on schema public to authenticated, service_role;

revoke all privileges on table
  public.interest_dimensions,
  public.assessments,
  public.assessment_questions,
  public.profiles,
  public.assessment_results,
  public.assessment_answers,
  public.result_dimension_scores
from public, anon, authenticated;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select on table
  public.interest_dimensions,
  public.assessments,
  public.assessment_questions,
  public.assessment_results,
  public.assessment_answers,
  public.result_dimension_scores
to authenticated;

grant all privileges on table
  public.interest_dimensions,
  public.assessments,
  public.assessment_questions,
  public.profiles,
  public.assessment_results,
  public.assessment_answers,
  public.result_dimension_scores
to service_role;

alter table public.interest_dimensions enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.profiles enable row level security;
alter table public.assessment_results enable row level security;
alter table public.assessment_answers enable row level security;
alter table public.result_dimension_scores enable row level security;

-- Shared, non-personal assessment content is readable only by authenticated
-- users; writes have no client grant or policy and are server/admin managed.
create policy interest_dimensions_read_authenticated
  on public.interest_dimensions for select to authenticated using (true);

create policy active_assessments_read_authenticated
  on public.assessments for select to authenticated using (is_active);

create policy active_assessment_questions_read_authenticated
  on public.assessment_questions for select to authenticated
  using (
    exists (
      select 1
      from public.assessments as assessment
      where assessment.id = assessment_id
        and assessment.version = assessment_version
        and assessment.is_active
    )
  );

-- Each user's profile and saved assessment data is isolated by auth.uid().
create policy profiles_read_own
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy profiles_insert_own
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy profiles_update_own
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy profiles_delete_own
  on public.profiles for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy assessment_results_read_own
  on public.assessment_results for select to authenticated
  using ((select auth.uid()) = user_id);

create policy assessment_answers_read_own
  on public.assessment_answers for select to authenticated
  using ((select auth.uid()) = user_id);

create policy result_dimension_scores_read_own
  on public.result_dimension_scores for select to authenticated
  using ((select auth.uid()) = user_id);

commit;

