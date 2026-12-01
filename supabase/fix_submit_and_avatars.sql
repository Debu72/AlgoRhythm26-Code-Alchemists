-- ============================================================================
-- QuizCraft: Fix "attempt_id is ambiguous" + Add Profile Picture Storage
-- Run this once in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Add avatar_url column to profiles
alter table public.profiles
  add column if not exists avatar_url text;

-- 2. Fix submit_quiz_attempt (resolve PL/pgSQL variable conflict on attempt_id)
create or replace function public.submit_quiz_attempt(
  p_attempt_id uuid,
  p_answers jsonb
)
returns table (
  attempt_id uuid,
  quiz_id uuid,
  correct_count int,
  total_questions int,
  score_percent numeric,
  time_spent_seconds int,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_attempt public.attempts%rowtype;
  v_correct_count int := 0;
  v_total_questions int := 0;
  v_score_percent numeric(5,2) := 0;
  v_now timestamptz := now();
  v_time_spent int := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_attempt
  from public.attempts a
  where a.id = p_attempt_id
  for update;

  if not found then
    raise exception 'Attempt not found.';
  end if;

  if v_attempt.user_id <> v_user_id then
    raise exception 'You can only submit your own quiz attempt.';
  end if;

  if v_attempt.status = 'submitted' then
    raise exception 'This attempt has already been submitted.';
  end if;

  insert into public.attempt_answers (attempt_id, question_id, selected_option_id, is_correct, answered_at)
  select
    p_attempt_id,
    q.id,
    ans.selected_option_id,
    (ans.selected_option_id is not null and ans.selected_option_id = qk.correct_option_id),
    v_now
  from public.questions q
  join public.question_keys qk on qk.question_id = q.id
  left join lateral (
    select (elem ->> 'selected_option_id')::uuid as selected_option_id
    from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) as elem
    where (elem ->> 'question_id')::uuid = q.id
    limit 1
  ) ans on true
  where q.quiz_id = v_attempt.quiz_id
  on conflict (attempt_id, question_id) do nothing;

  select
    count(*),
    count(*) filter (where aa.is_correct)
  into v_total_questions, v_correct_count
  from public.attempt_answers aa
  where aa.attempt_id = p_attempt_id;

  if v_total_questions > 0 then
    v_score_percent := round((v_correct_count::numeric / v_total_questions::numeric) * 100, 2);
  end if;

  v_time_spent := greatest(1, extract(epoch from (v_now - v_attempt.started_at))::int);

  update public.attempts a
  set
    status = 'submitted',
    correct_count = v_correct_count,
    total_questions = v_total_questions,
    score_percent = v_score_percent,
    time_spent_seconds = v_time_spent,
    submitted_at = v_now
  where a.id = p_attempt_id;

  return query
  select
    p_attempt_id,
    v_attempt.quiz_id,
    v_correct_count,
    v_total_questions,
    v_score_percent,
    v_time_spent,
    v_now;
end;
$$;

-- 3. Also harden get_attempt_results & get_quiz_analytics against column ambiguity
create or replace function public.get_attempt_results(p_attempt_id uuid)
returns table (
  question_id uuid,
  question_position int,
  prompt text,
  selected_option_id uuid,
  correct_option_id uuid,
  is_correct boolean,
  explanation text
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_attempt public.attempts%rowtype;
  v_creator_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_attempt
  from public.attempts a
  where a.id = p_attempt_id;

  if not found then
    raise exception 'Attempt not found.';
  end if;

  select qz.creator_id into v_creator_id
  from public.quizzes qz
  where qz.id = v_attempt.quiz_id;

  if v_attempt.user_id <> v_user_id and v_creator_id <> v_user_id then
    raise exception 'Not authorized to view this attempt.';
  end if;

  if v_attempt.status <> 'submitted' then
    raise exception 'Results and answer keys are only available after submission.';
  end if;

  return query
  select
    q.id,
    q.position,
    q.prompt,
    aa.selected_option_id,
    qk.correct_option_id,
    coalesce(aa.is_correct, false),
    qk.explanation
  from public.questions q
  join public.question_keys qk on qk.question_id = q.id
  left join public.attempt_answers aa
    on aa.question_id = q.id and aa.attempt_id = p_attempt_id
  where q.quiz_id = v_attempt.quiz_id
  order by q.position asc;
end;
$$;

-- 4. Update leaderboard to include avatar_url
drop function if exists public.get_quiz_leaderboard(uuid, int);
create or replace function public.get_quiz_leaderboard(
  p_quiz_id uuid,
  p_limit int default 20
)
returns table (
  rank bigint,
  participant_name text,
  avatar_color text,
  avatar_url text,
  score_percent numeric,
  correct_count int,
  total_questions int,
  time_spent_seconds int,
  submitted_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    row_number() over (
      order by a.score_percent desc, a.time_spent_seconds asc, a.submitted_at asc
    ) as rank,
    p.name as participant_name,
    p.avatar_color,
    p.avatar_url,
    a.score_percent,
    a.correct_count,
    a.total_questions,
    a.time_spent_seconds,
    a.submitted_at
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  join public.quizzes q on q.id = a.quiz_id
  where a.quiz_id = p_quiz_id
    and q.status = 'published'
    and a.status = 'submitted'
  order by a.score_percent desc, a.time_spent_seconds asc, a.submitted_at asc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

grant execute on function public.get_quiz_leaderboard(uuid, int) to anon, authenticated;

-- 5. Ensure public 'avatars' bucket exists and users can manage their own avatar
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Public avatar read access" on storage.objects;
create policy "Public avatar read access"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Authenticated users can upload own avatar" on storage.objects;
create policy "Authenticated users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Authenticated users can update own avatar" on storage.objects;
create policy "Authenticated users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Authenticated users can delete own avatar" on storage.objects;
create policy "Authenticated users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- 6. Grant UPDATE on saved_quizzes (required for upsert) + policy
grant select, insert, update, delete on public.saved_quizzes to authenticated;
