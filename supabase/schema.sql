-- ============================================================================
-- QuizCraft (PS 07) — Full Supabase PostgreSQL Schema, RLS & RPC Functions
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.quiz_status as enum ('draft', 'published');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.quiz_difficulty as enum ('Starter', 'Intermediate', 'Challenge');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.attempt_status as enum ('in_progress', 'submitted');
exception
  when duplicate_object then null;
end $$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Learner',
  email text not null,
  role text not null default 'Student',
  bio text not null default '',
  avatar_color text not null default 'bg-blue-600',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  subject text not null default 'General Knowledge',
  difficulty public.quiz_difficulty not null default 'Starter',
  estimated_minutes int not null default 5 check (estimated_minutes between 1 and 180),
  status public.quiz_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  position int not null check (position >= 1),
  prompt text not null check (char_length(trim(prompt)) > 0),
  created_at timestamptz not null default now(),
  unique (quiz_id, position)
);

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  position int not null check (position between 1 and 6),
  option_text text not null check (char_length(trim(option_text)) > 0),
  unique (question_id, position)
);

create table if not exists public.question_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option_id uuid not null references public.question_options(id) on delete cascade,
  explanation text
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.attempt_status not null default 'in_progress',
  correct_count int not null default 0 check (correct_count >= 0),
  total_questions int not null default 0 check (total_questions >= 0),
  score_percent numeric(5,2) not null default 0 check (score_percent between 0 and 100),
  time_spent_seconds int check (time_spent_seconds is null or time_spent_seconds >= 0),
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);

create table if not exists public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_id uuid references public.question_options(id) on delete set null,
  is_correct boolean not null default false,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create table if not exists public.saved_quizzes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, quiz_id)
);

-- ----------------------------------------------------------------------------
-- 3. INDEXES
-- ----------------------------------------------------------------------------
create index if not exists idx_quizzes_creator on public.quizzes(creator_id);
create index if not exists idx_quizzes_status_subject on public.quizzes(status, subject, created_at desc);
create index if not exists idx_questions_quiz on public.questions(quiz_id, position);
create index if not exists idx_options_question on public.question_options(question_id, position);
create index if not exists idx_attempts_user on public.attempts(user_id, started_at desc);
create index if not exists idx_attempts_leaderboard
  on public.attempts(quiz_id, status, score_percent desc, time_spent_seconds asc, submitted_at asc);
create index if not exists idx_attempt_answers_attempt on public.attempt_answers(attempt_id);

-- ----------------------------------------------------------------------------
-- 4. TRIGGERS
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_quizzes_updated_at on public.quizzes;
create trigger trg_quizzes_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'Student')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_keys enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.saved_quizzes enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Published quizzes are viewable by everyone, drafts by creator"
  on public.quizzes for select
  to anon, authenticated
  using (status = 'published' or auth.uid() = creator_id);

create policy "Authenticated users can create quizzes"
  on public.quizzes for insert
  to authenticated
  with check (auth.uid() = creator_id);

create policy "Only quiz creators can update their own quizzes"
  on public.quizzes for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

create policy "Only quiz creators can delete their own quizzes"
  on public.quizzes for delete
  to authenticated
  using (auth.uid() = creator_id);

create policy "Questions visible for published quizzes or creator"
  on public.questions for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.quizzes q
      where q.id = questions.quiz_id
        and (q.status = 'published' or q.creator_id = auth.uid())
    )
  );

create policy "Only quiz creators can manage their questions"
  on public.questions for all
  to authenticated
  using (
    exists (
      select 1 from public.quizzes q
      where q.id = questions.quiz_id and q.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.quizzes q
      where q.id = questions.quiz_id and q.creator_id = auth.uid()
    )
  );

create policy "Options visible for published quizzes or creator"
  on public.question_options for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.questions qs
      join public.quizzes q on q.id = qs.quiz_id
      where qs.id = question_options.question_id
        and (q.status = 'published' or q.creator_id = auth.uid())
    )
  );

create policy "Only quiz creators can manage their options"
  on public.question_options for all
  to authenticated
  using (
    exists (
      select 1 from public.questions qs
      join public.quizzes q on q.id = qs.quiz_id
      where qs.id = question_options.question_id and q.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.questions qs
      join public.quizzes q on q.id = qs.quiz_id
      where qs.id = question_options.question_id and q.creator_id = auth.uid()
    )
  );

create policy "Only quiz creators can read or edit answer keys"
  on public.question_keys for all
  to authenticated
  using (
    exists (
      select 1 from public.questions qs
      join public.quizzes q on q.id = qs.quiz_id
      where qs.id = question_keys.question_id and q.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.questions qs
      join public.quizzes q on q.id = qs.quiz_id
      where qs.id = question_keys.question_id and q.creator_id = auth.uid()
    )
  );

create policy "Users can view their own attempts and creators can view quiz attempts"
  on public.attempts for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.quizzes q
      where q.id = attempts.quiz_id and q.creator_id = auth.uid()
    )
  );

create policy "Users can view their own answers and creators can view quiz answers"
  on public.attempt_answers for select
  to authenticated
  using (
    exists (
      select 1 from public.attempts a
      join public.quizzes q on q.id = a.quiz_id
      where a.id = attempt_answers.attempt_id
        and (a.user_id = auth.uid() or q.creator_id = auth.uid())
    )
  );

create policy "Users can manage their own saved quizzes"
  on public.saved_quizzes for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. BACKEND RPC FUNCTIONS
-- ----------------------------------------------------------------------------

create or replace function public.start_quiz_attempt(p_quiz_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_quiz_status public.quiz_status;
  v_total_questions int;
  v_attempt_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required to start a quiz.';
  end if;

  select status into v_quiz_status
  from public.quizzes
  where id = p_quiz_id;

  if not found then
    raise exception 'Quiz not found.';
  end if;

  if v_quiz_status <> 'published' then
    raise exception 'Only published quizzes can be attempted.';
  end if;

  select count(*) into v_total_questions
  from public.questions
  where quiz_id = p_quiz_id;

  if v_total_questions = 0 then
    raise exception 'This quiz has no questions yet.';
  end if;

  insert into public.attempts (quiz_id, user_id, total_questions, status)
  values (p_quiz_id, v_user_id, v_total_questions, 'in_progress')
  returning id into v_attempt_id;

  return v_attempt_id;
end;
$$;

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
  from public.attempts
  where id = p_attempt_id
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

  update public.attempts
  set
    status = 'submitted',
    correct_count = v_correct_count,
    total_questions = v_total_questions,
    score_percent = v_score_percent,
    time_spent_seconds = v_time_spent,
    submitted_at = v_now
  where id = p_attempt_id;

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
  from public.attempts
  where id = p_attempt_id;

  if not found then
    raise exception 'Attempt not found.';
  end if;

  select creator_id into v_creator_id
  from public.quizzes
  where id = v_attempt.quiz_id;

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
    aa.is_correct,
    qk.explanation
  from public.questions q
  join public.question_keys qk on qk.question_id = q.id
  left join public.attempt_answers aa
    on aa.question_id = q.id and aa.attempt_id = p_attempt_id
  where q.quiz_id = v_attempt.quiz_id
  order by q.position asc;
end;
$$;

create or replace function public.get_quiz_analytics(p_quiz_id uuid)
returns table (
  attempt_id uuid,
  participant_id uuid,
  participant_name text,
  participant_email text,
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
  v_creator_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select creator_id into v_creator_id
  from public.quizzes
  where id = p_quiz_id;

  if not found then
    raise exception 'Quiz not found.';
  end if;

  if v_creator_id <> v_user_id then
    raise exception 'Only the quiz creator can view quiz analytics.';
  end if;

  return query
  select
    a.id,
    p.id,
    p.name,
    p.email,
    a.correct_count,
    a.total_questions,
    a.score_percent,
    a.time_spent_seconds,
    a.submitted_at
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  where a.quiz_id = p_quiz_id
    and a.status = 'submitted'
  order by a.submitted_at desc;
end;
$$;

create or replace function public.get_quiz_leaderboard(
  p_quiz_id uuid,
  p_limit int default 20
)
returns table (
  rank bigint,
  participant_name text,
  avatar_color text,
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

-- Public-safe aggregate stats per published quiz (so Home cards show attempts & avg score)
create or replace function public.get_published_quiz_stats()
returns table (
  quiz_id uuid,
  attempts_count bigint,
  average_score numeric
)
language sql
security definer
set search_path = public
as $$
  select
    a.quiz_id,
    count(*) as attempts_count,
    round(avg(a.score_percent), 0) as average_score
  from public.attempts a
  join public.quizzes q on q.id = a.quiz_id
  where q.status = 'published'
    and a.status = 'submitted'
  group by a.quiz_id;
$$;

-- ----------------------------------------------------------------------------
-- 7. SCHEMA & FUNCTION GRANTS FOR SUPABASE ROLES
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select on public.quizzes, public.questions, public.question_options to anon, authenticated;
grant insert, update, delete on public.quizzes, public.questions, public.question_options, public.question_keys to authenticated;
grant select on public.question_keys to authenticated;

grant select on public.attempts, public.attempt_answers to authenticated;
grant select, insert, update, delete on public.saved_quizzes to authenticated;

grant execute on function public.start_quiz_attempt(uuid) to authenticated;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;
grant execute on function public.get_attempt_results(uuid) to authenticated;
grant execute on function public.get_quiz_analytics(uuid) to authenticated;
grant execute on function public.get_quiz_leaderboard(uuid, int) to anon, authenticated;
grant execute on function public.get_published_quiz_stats() to anon, authenticated;
