begin;

insert into public.assessments (
  id,
  version,
  title,
  description,
  scale_labels,
  is_active
)
values (
  'assess-interests-v1',
  1,
  'What are you into?',
  'There are no right or wrong answers. Tell us how much you''d enjoy each activity.',
  '{
    "1": "Not for me",
    "2": "Probably not",
    "3": "Not sure",
    "4": "Sounds good",
    "5": "Love it"
  }'::jsonb,
  true
);

insert into public.assessment_questions (
  assessment_id,
  assessment_version,
  id,
  question_order,
  prompt,
  dimension
)
values
  ('assess-interests-v1', 1, 'q01', 1, 'Building or fixing things with my hands', 'realistic'),
  ('assess-interests-v1', 1, 'q02', 2, 'Figuring out how something works', 'investigative'),
  ('assess-interests-v1', 1, 'q03', 3, 'Drawing, designing or making music', 'artistic'),
  ('assess-interests-v1', 1, 'q04', 4, 'Helping a friend work through a problem', 'social'),
  ('assess-interests-v1', 1, 'q05', 5, 'Starting a small business or project', 'enterprising'),
  ('assess-interests-v1', 1, 'q06', 6, 'Organizing information so it''s neat and easy to find', 'conventional'),
  ('assess-interests-v1', 1, 'q07', 7, 'Working outdoors or with tools and machines', 'realistic'),
  ('assess-interests-v1', 1, 'q08', 8, 'Solving puzzles or science questions', 'investigative'),
  ('assess-interests-v1', 1, 'q09', 9, 'Writing stories or creating videos', 'artistic'),
  ('assess-interests-v1', 1, 'q10', 10, 'Teaching or coaching other people', 'social'),
  ('assess-interests-v1', 1, 'q11', 11, 'Convincing others to join an idea I believe in', 'enterprising'),
  ('assess-interests-v1', 1, 'q12', 12, 'Keeping track of plans, numbers or schedules', 'conventional');

commit;

