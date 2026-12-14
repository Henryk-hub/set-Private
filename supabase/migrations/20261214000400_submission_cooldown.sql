begin;

-- Prevent repeat submissions from rapidly creating anonymous result rows.
-- Lock the profile row so concurrent submissions by the same user serialize.
create or replace function public.enforce_assessment_submission_cooldown()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform profile.user_id
  from public.profiles as profile
  where profile.user_id = new.user_id
  for update;

  if exists (
    select 1
    from public.assessment_results as prior_result
    where prior_result.user_id = new.user_id
      and prior_result.completed_at > now() - interval '30 seconds'
  ) then
    raise exception using errcode = 'P0001', message = 'RATE_LIMITED';
  end if;

  return new;
end;
$$;

create trigger assessment_results_submission_cooldown
before insert on public.assessment_results
for each row execute function public.enforce_assessment_submission_cooldown();

revoke all on function public.enforce_assessment_submission_cooldown() from public, anon, authenticated;

commit;
