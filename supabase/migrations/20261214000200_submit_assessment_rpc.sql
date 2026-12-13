begin;

-- The browser may submit answers, but it cannot write result or score rows.
-- This trusted function validates the active version and computes scores in
-- PostgreSQL before returning the new result id.
create or replace function public.submit_assessment(
  p_assessment_id text,
  p_assessment_version integer,
  p_answers jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  question_count integer;
  new_result_id uuid;
begin
  if current_user_id is null then
    raise exception using errcode = '28000', message = 'UNAUTHENTICATED';
  end if;

  if not exists (
    select 1 from public.profiles profile where profile.user_id = current_user_id
  ) then
    raise exception using errcode = 'P0001', message = 'PROFILE_REQUIRED';
  end if;

  if not exists (
    select 1 from public.assessments assessment
    where assessment.id = p_assessment_id and assessment.version = p_assessment_version
  ) then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND';
  end if;

  if not exists (
    select 1 from public.assessments assessment
    where assessment.id = p_assessment_id
      and assessment.version = p_assessment_version
      and assessment.is_active
  ) then
    raise exception using errcode = 'P0001', message = 'ASSESSMENT_VERSION_MISMATCH';
  end if;

  if p_answers is null or jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED';
  end if;

  select count(*) into question_count
  from public.assessment_questions question
  where question.assessment_id = p_assessment_id
    and question.assessment_version = p_assessment_version;

  if question_count = 0 or exists (
    select 1
    from public.interest_dimensions dimension
    where not exists (
      select 1 from public.assessment_questions question
      where question.assessment_id = p_assessment_id
        and question.assessment_version = p_assessment_version
        and question.dimension = dimension.dimension
    )
  ) then
    raise exception using errcode = 'P0001', message = 'ASSESSMENT_CONFIGURATION_INVALID';
  end if;

  if jsonb_array_length(p_answers) <> question_count then
    raise exception using errcode = 'P0001', message = 'ASSESSMENT_INCOMPLETE';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_answers) as answer(item)
    where jsonb_typeof(answer.item) is distinct from 'object'
      or jsonb_typeof(answer.item -> 'questionId') is distinct from 'string'
      or jsonb_typeof(answer.item -> 'value') is distinct from 'number'
      or (answer.item ->> 'value') !~ '^[1-5]$'
      or length(btrim(answer.item ->> 'questionId')) = 0
  ) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_answers) as answer(item)
    cross join lateral jsonb_object_keys(answer.item) as answer_key(key)
    where answer_key.key not in ('questionId', 'value')
  ) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED';
  end if;

  if exists (
    select answer.item ->> 'questionId'
    from jsonb_array_elements(p_answers) as answer(item)
    group by answer.item ->> 'questionId'
    having count(*) > 1
  ) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_answers) as answer(item)
    where not exists (
      select 1 from public.assessment_questions question
      where question.assessment_id = p_assessment_id
        and question.assessment_version = p_assessment_version
        and question.id = answer.item ->> 'questionId'
    )
  ) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED';
  end if;

  insert into public.assessment_results (user_id, assessment_id, assessment_version)
  values (current_user_id, p_assessment_id, p_assessment_version)
  returning id into new_result_id;

  insert into public.assessment_answers (
    result_id, user_id, assessment_id, assessment_version, question_id, value
  )
  select new_result_id, current_user_id, p_assessment_id, p_assessment_version,
    submitted."questionId", submitted.value::smallint
  from jsonb_to_recordset(p_answers) as submitted("questionId" text, value integer);

  insert into public.result_dimension_scores (result_id, user_id, dimension, score)
  select new_result_id, current_user_id, dimension.dimension,
    round(((avg(answer.value::numeric) - 1) / 4) * 100)::smallint
  from public.interest_dimensions dimension
  join public.assessment_questions question
    on question.dimension = dimension.dimension
    and question.assessment_id = p_assessment_id
    and question.assessment_version = p_assessment_version
  join public.assessment_answers answer
    on answer.result_id = new_result_id and answer.question_id = question.id
  group by dimension.dimension;

  return new_result_id;
end;
$$;

revoke all on function public.submit_assessment(text, integer, jsonb) from public, anon;
grant execute on function public.submit_assessment(text, integer, jsonb) to authenticated;

commit;

