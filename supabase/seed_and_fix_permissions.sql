-- ============================================================================
-- QuizCraft: Fix Table/RPC Permissions + Seed Sample Community Quizzes
-- Run this once in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Ensure aggregate stats function exists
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

-- 2. Fix "permission denied for table quizzes" (Schema, Table & RPC Grants)
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select on public.quizzes, public.questions, public.question_options to anon, authenticated;
grant insert, update, delete on public.quizzes, public.questions, public.question_options, public.question_keys to authenticated;
grant select on public.question_keys to authenticated;

grant select on public.attempts, public.attempt_answers to authenticated;
grant select, insert, delete on public.saved_quizzes to authenticated;

grant execute on function public.start_quiz_attempt(uuid) to authenticated;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;
grant execute on function public.get_attempt_results(uuid) to authenticated;
grant execute on function public.get_quiz_analytics(uuid) to authenticated;
grant execute on function public.get_quiz_leaderboard(uuid, int) to anon, authenticated;
grant execute on function public.get_published_quiz_stats() to anon, authenticated;

-- 3. Seed Demo Creator (johndoe@example.com / 12345678) & Sample Quizzes
do $$
declare
  v_creator_id uuid;
  v_quiz_id uuid;
  v_q_id uuid;
  v_opt_a uuid;
  v_opt_b uuid;
  v_opt_c uuid;
  v_opt_d uuid;
begin
  -- Reuse existing user or johndoe@example.com if present
  select id into v_creator_id
  from auth.users
  where email = 'johndoe@example.com'
  limit 1;

  if v_creator_id is null then
    select id into v_creator_id
    from auth.users
    order by created_at asc
    limit 1;
  end if;

  if v_creator_id is null then
    v_creator_id := gen_random_uuid();
    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      v_creator_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'johndoe@example.com',
      crypt('12345678', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"name":"John Doe","role":"Student"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );
  end if;

  -- Ensure profile row exists
  insert into public.profiles (id, name, email, role, bio, avatar_color)
  values (
    v_creator_id,
    'John Doe',
    'johndoe@example.com',
    'Student',
    'Sharing bite-sized practice quizzes across science, math, and history.',
    'bg-blue-600'
  )
  on conflict (id) do nothing;

  -- --------------------------------------------------------------------------
  -- Sample Quiz 1: Inside the Living Cell
  -- --------------------------------------------------------------------------
  if not exists (select 1 from public.quizzes where title = 'Inside the Living Cell') then
    insert into public.quizzes (creator_id, title, description, subject, difficulty, estimated_minutes, status, featured)
    values (
      v_creator_id,
      'Inside the Living Cell',
      'A friendly tour through cell parts, energy makers, and how plants and animals keep life running.',
      'Science',
      'Starter',
      4,
      'published',
      true
    ) returning id into v_quiz_id;

    -- Q1
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 1, 'Which part of the cell turns food molecules into usable energy and is often called the cell''s powerhouse?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Nucleus') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Mitochondria') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Ribosome') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Golgi body') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_b, 'Mitochondria convert nutrients into chemical energy (ATP) that powers nearly everything a cell does.');

    -- Q2
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 2, 'What extra outer layer gives plant cells their firm, boxy shape compared to animal cells?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Cell wall') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Cytoplasm') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Nuclear membrane') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Vacuole lining') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_a, 'Plant cells have a sturdy cell wall made of cellulose outside their flexible cell membrane.');

    -- Q3
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 3, 'Where inside a plant cell does photosynthesis capture sunlight to make sugar?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Lysosome') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Chloroplast') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Centriole') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Ribosome') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_b, 'Chloroplasts contain green chlorophyll, which absorbs light energy to build glucose.');
  end if;

  -- --------------------------------------------------------------------------
  -- Sample Quiz 2: Everyday Geometry & Angles
  -- --------------------------------------------------------------------------
  if not exists (select 1 from public.quizzes where title = 'Everyday Geometry & Angles') then
    insert into public.quizzes (creator_id, title, description, subject, difficulty, estimated_minutes, status, featured)
    values (
      v_creator_id,
      'Everyday Geometry & Angles',
      'Sharpen your intuition on triangles, circles, and smart shortcuts without needing a calculator.',
      'Mathematics',
      'Starter',
      5,
      'published',
      false
    ) returning id into v_quiz_id;

    -- Q1
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 1, 'If two angles inside a triangle measure 45° and 65°, what is the measure of the third angle?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, '60°') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, '70°') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, '75°') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, '80°') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_b, 'The three interior angles of any flat triangle add up to 180°. 180 − (45 + 65) = 70°.');

    -- Q2
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 2, 'What do we call a straight line segment passing through the center of a circle from one edge to the opposite edge?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Radius') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Chord') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Diameter') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Tangent') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_c, 'The diameter passes straight through the center and is always twice the radius.');

    -- Q3
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 3, 'How many degrees are in a full turn all the way around a single point?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, '180°') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, '270°') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, '360°') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, '400°') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_c, 'A complete circle rotation equals 360°, which is four right angles of 90° each.');
  end if;

  -- --------------------------------------------------------------------------
  -- Sample Quiz 3: Crossroads of the Silk Road
  -- --------------------------------------------------------------------------
  if not exists (select 1 from public.quizzes where title = 'Crossroads of the Silk Road') then
    insert into public.quizzes (creator_id, title, description, subject, difficulty, estimated_minutes, status, featured)
    values (
      v_creator_id,
      'Crossroads of the Silk Road',
      'Trade routes, inventions, and ideas that connected Asia, the Middle East, and Europe.',
      'History',
      'Intermediate',
      4,
      'published',
      false
    ) returning id into v_quiz_id;

    -- Q1
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 1, 'Which valuable craft secret traveled west from China along the Silk Road and transformed how books were made?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Papermaking') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Bronze casting') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Glassblowing') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Olive pressing') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_a, 'Papermaking spread from China through Central Asia and made writing far more affordable.');

    -- Q2
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 2, 'Which Central Asian oasis city became famous for its turquoise-domed learning centers and bustling bazaars?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Samarkand') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Carthage') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Athens') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Kyoto') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_a, 'Samarkand sat right at the heart of Silk Road trade between China, Persia, and India.');

    -- Q3
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 3, 'Which domesticated animal was especially prized for carrying heavy loads across dry stretches like the Taklamakan Desert?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'Bactrian two-humped camel') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'Mountain llama') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'Draft horse') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, 'Water buffalo') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_a, 'Bactrian camels could handle both scorching summer heat and freezing winter winds.');
  end if;

  -- --------------------------------------------------------------------------
  -- Sample Quiz 4: Puzzles in Everyday Logic
  -- --------------------------------------------------------------------------
  if not exists (select 1 from public.quizzes where title = 'Puzzles in Everyday Logic') then
    insert into public.quizzes (creator_id, title, description, subject, difficulty, estimated_minutes, status, featured)
    values (
      v_creator_id,
      'Puzzles in Everyday Logic',
      'Fun pattern-spotting, step-by-step thinking, and number puzzles designed for curious minds.',
      'Computing',
      'Intermediate',
      4,
      'published',
      false
    ) returning id into v_quiz_id;

    -- Q1
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 1, 'What comes next in this sequence: 2, 6, 12, 20, 30, ___?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, '36') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, '40') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, '42') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, '44') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_c, 'The gaps increase by 2 each step: +4, +6, +8, +10, so the next gap is +12 (30 + 12 = 42).');

    -- Q2
    insert into public.questions (quiz_id, position, prompt)
    values (v_quiz_id, 2, 'You are looking up a friend''s name in a sorted 1,000-page directory by opening right in the middle each time. Roughly how many tries does it take at most?')
    returning id into v_q_id;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 1, 'About 10 tries') returning id into v_opt_a;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 2, 'About 50 tries') returning id into v_opt_b;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 3, 'About 250 tries') returning id into v_opt_c;
    insert into public.question_options (question_id, position, option_text) values (v_q_id, 4, '500 tries') returning id into v_opt_d;
    insert into public.question_keys (question_id, correct_option_id, explanation)
    values (v_q_id, v_opt_a, 'Halving 1,000 ten times narrows it down to 1 (since 2^10 = 1,024).');
  end if;
end $$;
