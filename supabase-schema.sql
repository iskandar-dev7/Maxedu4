-- MAX EDU Supabase schema setup.
-- Run this in the Supabase SQL Editor. It never uses a service-role/secret key.
-- Google OAuth client credentials and callback URLs are configured in Supabase Auth,
-- not by this database schema.
-- In Authentication settings, turn on "Allow new users to sign up" for public
-- student registration from the sign-in page.

create extension if not exists http with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists full_name text,
  add column if not exists role text not null default 'student',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create sequence if not exists public.account_code_seq;

alter table public.profiles
  add column if not exists login_id text,
  add column if not exists auth_email text,
  add column if not exists account_code text,
  add column if not exists is_provisioned boolean,
  add column if not exists avatar_url text;

update public.profiles
set is_provisioned = true
where is_provisioned is null;

update public.profiles
set account_code = 'MAX-' || lpad(nextval('public.account_code_seq')::text, 6, '0')
where account_code is null;

alter table public.profiles
  alter column account_code set default ('MAX-' || lpad(nextval('public.account_code_seq')::text, 6, '0')),
  alter column account_code set not null,
  alter column is_provisioned set default false,
  alter column is_provisioned set not null;

create unique index if not exists profiles_login_id_lower_uidx
  on public.profiles (lower(login_id))
  where login_id is not null;
create unique index if not exists profiles_auth_email_lower_uidx
  on public.profiles (lower(auth_email))
  where auth_email is not null;
create unique index if not exists profiles_account_code_uidx
  on public.profiles (account_code);

-- Normalize older profile role columns and constraints before Auth inserts a profile.
alter table public.profiles alter column role drop default;

-- Policies can depend on the role column type, so remove them before changing it.
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
  loop
    execute format('drop policy %I on public.profiles', existing_policy.policyname);
  end loop;
end;
$$;

do $$
declare
  role_constraint record;
begin
  for role_constraint in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', role_constraint.conname);
  end loop;
end;
$$;

alter table public.profiles alter column role type text using role::text;

update public.profiles
set role = 'student'
where role is null or role not in ('student', 'teacher', 'admin');

alter table public.profiles
  alter column role set default 'student',
  alter column role set not null;

alter table public.profiles
  add constraint profiles_role_check check (role in ('student', 'teacher', 'admin'));

-- A profile must always have a non-empty name, including for Auth users created
-- outside the website.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_role text;
  is_public_signup boolean;
begin
  is_public_signup := coalesce(new.raw_user_meta_data ->> 'registration_source' = 'public', false);
  selected_role := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  if is_public_signup or selected_role not in ('student', 'teacher') then
    selected_role := 'student';
  end if;

  insert into public.profiles (id, full_name, role, auth_email, is_provisioned)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(btrim(concat_ws(
        ' ',
        new.raw_user_meta_data ->> 'given_name',
        new.raw_user_meta_data ->> 'family_name'
      )), ''),
      nullif(btrim(new.email), ''),
      'MAX EDU foydalanuvchisi'
    ),
    selected_role,
    lower(new.email),
    is_public_signup
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Remove legacy profile triggers on auth.users before installing the single
-- trigger used by this schema. Older triggers may point at outdated columns.
do $$
declare
  legacy_trigger record;
begin
  for legacy_trigger in
    select trigger_row.tgname
    from pg_trigger as trigger_row
    join pg_proc as trigger_function on trigger_function.oid = trigger_row.tgfoid
    join pg_namespace as function_schema on function_schema.oid = trigger_function.pronamespace
    where trigger_row.tgrelid = 'auth.users'::regclass
      and not trigger_row.tgisinternal
      and (
        trigger_row.tgname in ('on_auth_user_created', 'on_auth_user_created_profile')
        or (
          function_schema.nspname = 'public'
          and trigger_function.proname in ('handle_new_user', 'handle_new_user_profile')
        )
      )
  loop
    execute format('drop trigger %I on auth.users', legacy_trigger.tgname);
  end loop;
end;
$$;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) > 0),
  phone text,
  course_id uuid not null references public.courses(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.students
  add column if not exists auth_user_id uuid references auth.users(id) on delete cascade,
  add column if not exists account_code text,
  add column if not exists login_id text;

create index if not exists students_auth_user_id_idx on public.students(auth_user_id);

create table if not exists public.student_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  level text not null check (length(btrim(level)) between 1 and 80),
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (course_id, name)
);

create table if not exists public.student_group_memberships (
  student_id uuid primary key references public.students(id) on delete cascade,
  group_id uuid not null references public.student_groups(id) on delete cascade,
  assigned_at timestamptz not null default now()
);

create index if not exists student_group_memberships_group_id_idx
  on public.student_group_memberships(group_id, student_id);

create table if not exists public.student_group_teachers (
  group_id uuid not null references public.student_groups(id) on delete cascade,
  teacher_user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (group_id, teacher_user_id)
);

create or replace function public.ensure_student_group_course()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  student_course_id uuid;
  group_course_id uuid;
begin
  select course_id into student_course_id
  from public.students
  where id = new.student_id;

  select course_id into group_course_id
  from public.student_groups
  where id = new.group_id;

  if student_course_id is null or group_course_id is distinct from student_course_id then
    raise exception 'Student and group must belong to the same course.';
  end if;

  return new;
end;
$$;

drop trigger if exists student_group_memberships_course_check on public.student_group_memberships;
create trigger student_group_memberships_course_check
  before insert or update
  on public.student_group_memberships
  for each row execute function public.ensure_student_group_course();

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null default current_date,
  status text not null check (status in ('present', 'late', 'absent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, attendance_date)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  payment_month date not null check (extract(day from payment_month) = 1),
  amount numeric(12, 2) not null check (amount >= 0),
  status text not null check (status in ('paid', 'unpaid')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, payment_month)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (length(btrim(author_name)) between 1 and 80),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (length(btrim(message)) between 10 and 600),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.courses
  add column if not exists price_uzs integer not null default 350000;

update public.courses
set price_uzs = 350000
where price_uzs <> 350000;

create table if not exists public.course_payment_orders (
  order_token uuid primary key default gen_random_uuid(),
  merchant_prepare_id integer generated always as identity unique,
  course_id uuid not null references public.courses(id) on delete restrict,
  student_name text not null check (length(btrim(student_name)) between 1 and 80),
  phone text not null check (length(btrim(phone)) between 9 and 20),
  amount_uzs integer not null check (amount_uzs > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  click_trans_id bigint unique,
  click_paydoc_id bigint,
  prepared_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists students_course_id_idx on public.students(course_id);
create index if not exists attendance_date_idx on public.attendance(attendance_date);
create index if not exists attendance_student_id_idx on public.attendance(student_id);
create index if not exists payments_month_idx on public.payments(payment_month);
create index if not exists payments_student_id_idx on public.payments(student_id);
create index if not exists reviews_approved_created_at_idx
  on public.reviews(created_at desc) where is_approved;
create index if not exists course_payment_orders_status_created_at_idx
  on public.course_payment_orders(status, created_at desc);

-- Normalize the course slugs already present in this project without changing
-- their UUIDs, so existing teacher links remain valid.
update public.courses as old_course
set slug = 'matematika'
where old_course.slug = 'math-base'
  and not exists (select 1 from public.courses where slug = 'matematika');

update public.courses as old_course
set slug = 'ingliz-tili'
where old_course.slug = 'english-base'
  and not exists (select 1 from public.courses where slug = 'ingliz-tili');

update public.courses as old_course
set slug = 'biologiya'
where old_course.slug = 'biology-base'
  and not exists (select 1 from public.courses where slug = 'biologiya');

update public.courses as old_course
set slug = 'rus-tili'
where old_course.slug = 'russian-base'
  and not exists (select 1 from public.courses where slug = 'rus-tili');

update public.courses as old_course
set slug = 'pochemuchka-ru'
where old_course.slug = 'preschool-base'
  and not exists (select 1 from public.courses where slug = 'pochemuchka-ru');

insert into public.courses (
  slug, title, category, category_label, description,
  icon_text, icon_class, sort_order, is_published
) values
  ('matematika', 'Matematika', 'math', 'Aniq fanlar',
   'Mantiqiy fikrlash va masalalarni yechish ko‘nikmalarini rivojlantiring.',
   'π', 'math-icon', 1, true),
  ('ingliz-tili', 'Ingliz tili', 'english', 'Tillar',
   'Ingliz tilida erkin muloqot qilish uchun mustahkam poydevor yarating.',
   'EN', 'english-icon', 2, true),
  ('biologiya', 'Biologiya', 'biology', 'Tabiiy fanlar',
   'Tabiat, tirik organizmlar va inson tanasi haqidagi bilimlaringizni oshiring.',
   '✳', 'biology-icon', 3, true),
  ('rus-tili', 'Rus tili', 'russian', 'Tillar',
   'Rus tilida o‘qish, yozish va kundalik suhbat ko‘nikmalarini o‘rganing.',
   'RU', 'russian-icon', 4, true),
  ('pochemuchka-ru', 'Почемучка', 'preschool', 'Maktabgacha ta’lim · RU',
   'Занятия для любознательных детей на русском языке.',
   '?', 'preschool-icon', 5, true),
  ('pochemuchka-uz', 'Почемучка (o‘zbek)', 'preschool', 'Maktabgacha ta’lim · UZ',
   'Qiziquvchan bolalar uchun o‘zbek tilidagi maktabgacha mashg‘ulotlar.',
   '?', 'preschool-icon', 6, true)
on conflict (slug) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and profile.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_admin() to anon;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.student_groups enable row level security;
alter table public.student_group_memberships enable row level security;
alter table public.student_group_teachers enable row level security;
alter table public.attendance enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.course_payment_orders enable row level security;

-- Replace existing policies on these app tables so older permissive rules cannot
-- accidentally bypass the admin-only access rules below.
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'courses', 'teachers', 'students', 'attendance', 'payments', 'reviews', 'course_payment_orders')
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$$;

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin
  on public.profiles for select to authenticated
  using (id = auth.uid() or (select public.is_admin()));

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_self_register on public.profiles;

drop policy if exists profiles_admin_manage on public.profiles;
create policy profiles_admin_manage
  on public.profiles for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists courses_read_published_or_admin on public.courses;
create policy courses_read_published_or_admin
  on public.courses for select to anon, authenticated
  using (is_published or (select public.is_admin()));

drop policy if exists courses_admin_manage on public.courses;
create policy courses_admin_manage
  on public.courses for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists teachers_read_active_or_admin on public.teachers;
create policy teachers_read_active_or_admin
  on public.teachers for select to anon, authenticated
  using (
    (is_active and exists (
      select 1 from public.courses
      where courses.id = teachers.course_id and courses.is_published
    ))
    or (select public.is_admin())
  );

drop policy if exists teachers_admin_manage on public.teachers;
create policy teachers_admin_manage
  on public.teachers for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists students_admin_manage on public.students;
create policy students_admin_manage
  on public.students for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists student_groups_admin_manage on public.student_groups;
create policy student_groups_admin_manage
  on public.student_groups for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists student_group_memberships_admin_manage on public.student_group_memberships;
create policy student_group_memberships_admin_manage
  on public.student_group_memberships for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists student_group_teachers_admin_manage on public.student_group_teachers;
create policy student_group_teachers_admin_manage
  on public.student_group_teachers for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists attendance_admin_manage on public.attendance;
create policy attendance_admin_manage
  on public.attendance for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists payments_admin_manage on public.payments;
create policy payments_admin_manage
  on public.payments for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists reviews_read_approved_or_admin on public.reviews;
create policy reviews_read_approved_or_admin
  on public.reviews for select to anon, authenticated
  using (is_approved or (select public.is_admin()));

drop policy if exists reviews_public_submit on public.reviews;
create policy reviews_public_submit
  on public.reviews for insert to anon, authenticated
  with check (not is_approved);

drop policy if exists reviews_admin_manage on public.reviews;
create policy reviews_admin_manage
  on public.reviews for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.courses, public.teachers to anon, authenticated;
revoke all on public.reviews from public, anon;
grant select, insert on public.reviews to anon;
grant select on public.reviews to authenticated;
revoke all on public.course_payment_orders from public, anon, authenticated;
grant all on public.course_payment_orders to service_role;
grant usage, select on sequence public.course_payment_orders_merchant_prepare_id_seq to service_role;
grant select, insert, update, delete on
  public.profiles, public.courses, public.teachers,
  public.students, public.student_groups, public.student_group_memberships, public.student_group_teachers,
  public.attendance, public.payments, public.reviews
to authenticated;
grant select, insert, update, delete on
  public.profiles, public.students, public.student_groups, public.student_group_memberships, public.student_group_teachers
to service_role;
grant usage, select on sequence public.account_code_seq to service_role;
revoke all on public.students, public.attendance, public.payments from anon;

-- After creating the Auth user, ensure its public.profiles row has role = 'admin'.
-- In the SQL Editor, replace the email below and run:
-- insert into public.profiles (id, full_name, role)
-- select id, coalesce(raw_user_meta_data ->> 'full_name', email), 'admin'
-- from auth.users
-- where email = 'YOUR_ADMIN_EMAIL'
-- on conflict (id) do update set role = 'admin', updated_at = now();

select exists (
  select 1
  from pg_trigger as trigger_row
  join pg_proc as trigger_function on trigger_function.oid = trigger_row.tgfoid
  where trigger_row.tgrelid = 'auth.users'::regclass
    and trigger_row.tgname = 'on_auth_user_created_profile'
    and trigger_function.proname = 'handle_new_user_profile'
    and not trigger_row.tgisinternal
) as auth_profile_trigger_installed;

alter table public.profiles
  add column if not exists is_teacher_approved boolean not null default false;

create table if not exists public.site_content (
  content_key text primary key check (length(btrim(content_key)) between 1 and 80),
  label text not null check (length(btrim(label)) between 1 and 120),
  content_value text not null check (length(content_value) <= 2000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

insert into public.site_content (content_key, label, content_value) values
  ('hero_badge', 'Hero belgisi', 'Har kuni oz-ozdan, katta natijaga'),
  ('hero_title', 'Bosh sarlavha', 'Bilim olishni qiziqarli odatga aylantiring'),
  ('hero_description', 'Bosh sahifa tavsifi', 'Qisqa darslar, interaktiv testlar va uy vazifalari bilan o‘zingizga mos tezlikda o‘rganing. Har bir yutuq uchun coin to‘plang.'),
  ('hero_cta', 'Asosiy tugma', 'O‘rganishni boshlash'),
  ('benefit_one_title', 'Afzallik 1 sarlavhasi', 'O‘zingizga mos fan'),
  ('benefit_one_text', 'Afzallik 1 matni', 'Qiziqqan yo‘nalishingizni tanlang.'),
  ('benefit_two_title', 'Afzallik 2 sarlavhasi', 'Qisqa mashqlar'),
  ('benefit_two_text', 'Afzallik 2 matni', 'Bilimni test va uy vazifasi bilan mustahkamlang.'),
  ('benefit_three_title', 'Afzallik 3 sarlavhasi', 'Yutuqlar uchun coin'),
  ('benefit_three_text', 'Afzallik 3 matni', 'Natijangiz va mehnatingiz uchun coin oling.'),
  ('courses_badge', 'Fanlar belgisi', 'MAX EDU o‘quv yo‘li'),
  ('courses_title', 'Fanlar sarlavhasi', 'O‘zingizga mos fanni tanlang'),
  ('courses_description', 'Fanlar tavsifi', 'Har bir fan ichida sizni darslar, testlar va uy vazifalari kutmoqda.')
on conflict (content_key) do nothing;

create table if not exists public.learning_tasks (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  group_id uuid references public.student_groups(id),
  module_name text not null default 'Umumiy',
  task_type text not null check (task_type in ('quiz', 'homework', 'text')),
  title text not null check (length(btrim(title)) between 1 and 120),
  description text not null check (length(btrim(description)) between 1 and 1200),
  coin_reward integer not null check (coin_reward between 1 and 100),
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.learning_tasks
  drop constraint if exists learning_tasks_task_type_check;
alter table public.learning_tasks
  add constraint learning_tasks_task_type_check
  check (task_type in ('quiz', 'homework', 'text'));
alter table public.learning_tasks
  add column if not exists group_id uuid references public.student_groups(id),
  add column if not exists module_name text not null default 'Umumiy';
alter table public.learning_tasks
  drop constraint if exists learning_tasks_module_name_check;
alter table public.learning_tasks
  add constraint learning_tasks_module_name_check
  check (length(btrim(module_name)) between 1 and 80);

create or replace function public.ensure_learning_task_group_course()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  group_course_id uuid;
begin
  if new.group_id is null then
    return new;
  end if;

  select course_id into group_course_id
  from public.student_groups
  where id = new.group_id;

  if group_course_id is distinct from new.course_id then
    raise exception 'Vazifa va guruh bir fanga tegishli bo‘lishi kerak.';
  end if;

  return new;
end;
$$;

drop trigger if exists learning_tasks_group_course_check on public.learning_tasks;
create trigger learning_tasks_group_course_check
  before insert or update of group_id, course_id
  on public.learning_tasks
  for each row execute function public.ensure_learning_task_group_course();

create table if not exists public.course_lessons (
  course_id uuid primary key references public.courses(id) on delete cascade,
  file_name text not null check (length(btrim(file_name)) between 1 and 255),
  file_path text not null unique,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.learning_homework_answer_keys (
  task_id uuid primary key references public.learning_tasks(id) on delete cascade,
  correct_answer text not null check (length(btrim(correct_answer)) between 1 and 500),
  created_at timestamptz not null default now()
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('max-edu-lessons', 'max-edu-lessons', true, 10485760, array['text/html'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.learning_questions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.learning_tasks(id) on delete cascade,
  prompt text not null check (length(btrim(prompt)) between 1 and 500),
  options jsonb not null check (
    jsonb_typeof(options) = 'array'
    and jsonb_array_length(options) = 4
  ),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_answer_keys (
  question_id uuid primary key references public.learning_questions(id) on delete cascade,
  correct_option smallint not null check (correct_option between 1 and 4)
);

create table if not exists public.learning_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.learning_tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  correct_answers integer not null check (correct_answers >= 0),
  total_questions integer not null check (total_questions > 0),
  score_percent integer not null check (score_percent between 0 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.homework_submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.learning_tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answer text not null check (length(btrim(answer)) between 1 and 5000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  feedback text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (task_id, user_id)
);

alter table public.homework_submissions
  drop constraint if exists homework_submissions_answer_check,
  drop constraint if exists homework_submissions_answer_length_check;

alter table public.homework_submissions
  add constraint homework_submissions_answer_length_check
  check (length(btrim(answer)) between 1 and 5000);

create table if not exists public.student_coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.learning_tasks(id) on delete restrict,
  reason text not null check (reason in ('quiz_pass', 'homework_approved')),
  amount integer not null check (amount between 1 and 100),
  created_at timestamptz not null default now(),
  unique (user_id, task_id, reason)
);

create table if not exists public.coin_shop_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null check (item_key in ('pen', 'notebook', 'paper_a4', 'stickers', 'course_discount')),
  item_name text not null,
  coin_cost integer not null check (coin_cost > 0),
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'cancelled', 'used')),
  created_at timestamptz not null default now()
);

create index if not exists coin_shop_redemptions_user_idx
  on public.coin_shop_redemptions(user_id, created_at desc);
create unique index if not exists coin_shop_one_pending_discount_idx
  on public.coin_shop_redemptions(user_id)
  where item_key = 'course_discount' and status = 'pending';

-- Retire the generic assignments previously seeded by this schema; admins publish real tasks.
update public.learning_tasks
set is_published = false
where created_by is null
  and task_type = 'homework'
  and title in (
    'Matematika: kundalik masala',
    'Ingliz tili: 10 ta jumla',
    'Biologiya: tirik organizmlar',
    'Русский язык: мини-сочинение',
    'Почемучка: наблюдение',
    'Pochemuchka: kuzatuv'
  );

create index if not exists learning_tasks_course_published_idx
  on public.learning_tasks(course_id, is_published, sort_order);
create index if not exists learning_tasks_group_idx
  on public.learning_tasks(group_id, is_published);
create index if not exists learning_questions_task_order_idx
  on public.learning_questions(task_id, sort_order);
create index if not exists learning_quiz_attempts_user_task_idx
  on public.learning_quiz_attempts(user_id, task_id, created_at desc);
create index if not exists homework_submissions_status_idx
  on public.homework_submissions(status, created_at);
create index if not exists student_coin_transactions_user_idx
  on public.student_coin_transactions(user_id, created_at desc);

create or replace function public.is_learning_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = auth.uid()
      and (
        profile.role = 'admin'
        or (profile.role = 'teacher' and profile.is_teacher_approved)
      )
  );
$$;

revoke all on function public.is_learning_reviewer() from public, anon;
grant execute on function public.is_learning_reviewer() to authenticated;

drop function if exists public.create_learning_task(uuid, text, text, text, integer, jsonb);
drop function if exists public.create_learning_task(uuid, text, text, text, integer, jsonb, text);

create or replace function public.can_access_learning_group(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_group_id is null or exists (
    select 1
    from public.student_group_memberships as membership
    join public.students as student on student.id = membership.student_id
    where membership.group_id = p_group_id
      and student.auth_user_id = auth.uid()
  );
$$;

revoke all on function public.can_access_learning_group(uuid) from public, anon;
grant execute on function public.can_access_learning_group(uuid) to authenticated;

create or replace function public.create_learning_task(
  p_course_id uuid,
  p_task_type text,
  p_title text,
  p_description text,
  p_coin_reward integer,
  p_questions jsonb,
  p_correct_answer text default null,
  p_group_id uuid default null,
  p_module_name text default 'Umumiy'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_task_id uuid;
  question_data jsonb;
  created_question_id uuid;
  option_count integer;
begin
  if not public.is_admin() then
    raise exception 'Faqat administrator vazifa qo‘sha oladi.';
  end if;
  if p_task_type not in ('quiz', 'homework', 'text') then
    raise exception 'Vazifa turi noto‘g‘ri.';
  end if;
  if p_title is null or length(btrim(p_title)) not between 1 and 120
    or p_description is null or length(btrim(p_description)) not between 1 and 1200 then
    raise exception 'Vazifa nomi yoki ko‘rsatmasi noto‘g‘ri.';
  end if;
  if p_module_name is null or length(btrim(p_module_name)) not between 1 and 80 then
    raise exception 'Modul nomi 1–80 belgi bo‘lishi kerak.';
  end if;
  if p_coin_reward not between 1 and 100 then
    raise exception 'Coin miqdori 1 dan 100 gacha bo‘lishi kerak.';
  end if;
  if p_task_type = 'homework'
    and (p_correct_answer is null or length(btrim(p_correct_answer)) not between 1 and 500) then
    raise exception 'Uy vazifasi uchun to‘g‘ri javobni kiriting (1–500 belgi).';
  end if;
  if p_task_type in ('quiz', 'text') and p_correct_answer is not null then
    raise exception 'Test va matnli uy vazifa uchun javob kaliti yuborib bo‘lmaydi.';
  end if;
  if not exists (select 1 from public.courses where id = p_course_id) then
    raise exception 'Tanlangan fan topilmadi.';
  end if;
  if p_group_id is not null and not exists (
    select 1 from public.student_groups
    where id = p_group_id and course_id = p_course_id
  ) then
    raise exception 'Tanlangan guruh ushbu fanga tegishli emas.';
  end if;
  if jsonb_typeof(p_questions) is distinct from 'array' then
    raise exception 'Savollar ro‘yxati noto‘g‘ri.';
  end if;
  if p_task_type = 'quiz' and jsonb_array_length(p_questions) = 0 then
    raise exception 'Testda kamida bitta savol bo‘lishi kerak.';
  end if;
  if p_task_type in ('homework', 'text') and jsonb_array_length(p_questions) <> 0 then
    raise exception 'Uy vazifasiga test savollari berib bo‘lmaydi.';
  end if;

  insert into public.learning_tasks (
    course_id, group_id, module_name, task_type, title, description, coin_reward, created_by
  ) values (
    p_course_id, p_group_id, btrim(p_module_name), p_task_type,
    btrim(p_title), btrim(p_description), p_coin_reward, auth.uid()
  )
  returning id into created_task_id;

  if p_task_type = 'homework' then
    insert into public.learning_homework_answer_keys (task_id, correct_answer)
    values (created_task_id, btrim(p_correct_answer));
  end if;

  for question_data in select value from jsonb_array_elements(p_questions)
  loop
    if jsonb_typeof(question_data) is distinct from 'object'
      or jsonb_typeof(question_data -> 'prompt') is distinct from 'string'
      or jsonb_typeof(question_data -> 'options') is distinct from 'array'
      or jsonb_typeof(question_data -> 'correct_option') is distinct from 'number'
      or (question_data ->> 'correct_option') !~ '^[1-4]$'
      or length(btrim(question_data ->> 'prompt')) not between 1 and 500 then
      raise exception 'Test savoli yoki javoblari noto‘g‘ri.';
    end if;

    select count(*) into option_count
    from jsonb_array_elements(question_data -> 'options') as option_item(value)
    where jsonb_typeof(option_item.value) = 'string'
      and length(btrim(option_item.value #>> '{}')) between 1 and 200;

    if option_count <> 4 or jsonb_array_length(question_data -> 'options') <> 4 then
      raise exception 'Har bir test savolida 4 ta bo‘sh bo‘lmagan javob bo‘lishi kerak.';
    end if;

    insert into public.learning_questions (task_id, prompt, options, sort_order)
    values (
      created_task_id,
      btrim(question_data ->> 'prompt'),
      question_data -> 'options',
      (select count(*) from public.learning_questions where task_id = created_task_id)
    )
    returning id into created_question_id;

    insert into public.learning_answer_keys (question_id, correct_option)
    values (created_question_id, (question_data ->> 'correct_option')::smallint);
  end loop;

  return created_task_id;
end;
$$;

create or replace function public.submit_learning_quiz(
  p_task_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  selected_task public.learning_tasks%rowtype;
  answer_item jsonb;
  question_count integer;
  distinct_answer_count integer;
  correct_count integer;
  score_percent integer;
  awarded_coins integer := 0;
begin
  if current_user_id is null then
    raise exception 'Testni topshirish uchun hisobga kiring.';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'Test javoblari noto‘g‘ri yuborildi.';
  end if;

  select * into selected_task
  from public.learning_tasks
  where id = p_task_id
    and task_type = 'quiz'
    and is_published
    and public.can_access_learning_group(group_id);
  if not found then
    raise exception 'Test topilmadi yoki nashr qilinmagan.';
  end if;

  select count(*) into question_count
  from public.learning_questions
  where task_id = p_task_id;
  if question_count = 0 or jsonb_array_length(p_answers) <> question_count then
    raise exception 'Testning barcha savollariga javob bering.';
  end if;

  for answer_item in select value from jsonb_array_elements(p_answers)
  loop
    if jsonb_typeof(answer_item) is distinct from 'object'
      or jsonb_typeof(answer_item -> 'question_id') is distinct from 'string'
      or (answer_item ->> 'question_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(answer_item -> 'option') is distinct from 'number'
      or (answer_item ->> 'option') !~ '^[1-4]$' then
      raise exception 'Test javoblarining formati noto‘g‘ri.';
    end if;
  end loop;

  select count(distinct value ->> 'question_id')
  into distinct_answer_count
  from jsonb_array_elements(p_answers);
  if distinct_answer_count <> question_count then
    raise exception 'Har bir savolga faqat bitta javob belgilang.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_answers) as answer(value)
    left join public.learning_questions as question
      on question.id = (answer.value ->> 'question_id')::uuid
      and question.task_id = p_task_id
    where question.id is null
  ) then
    raise exception 'Testda mavjud bo‘lmagan savol bor.';
  end if;

  select count(*) into correct_count
  from jsonb_array_elements(p_answers) as answer(value)
  join public.learning_questions as question
    on question.id = (answer.value ->> 'question_id')::uuid
    and question.task_id = p_task_id
  join public.learning_answer_keys as answer_key
    on answer_key.question_id = question.id
    and answer_key.correct_option = (answer.value ->> 'option')::smallint;

  score_percent := floor(correct_count * 100.0 / question_count)::integer;
  insert into public.learning_quiz_attempts (
    task_id, user_id, correct_answers, total_questions, score_percent
  ) values (
    p_task_id, current_user_id, correct_count, question_count, score_percent
  );

  if score_percent >= 70 then
    insert into public.student_coin_transactions (user_id, task_id, reason, amount)
    values (current_user_id, p_task_id, 'quiz_pass', selected_task.coin_reward)
    on conflict (user_id, task_id, reason) do nothing
    returning amount into awarded_coins;
    if not found then
      awarded_coins := 0;
    end if;
  end if;

  return jsonb_build_object(
    'correct_answers', correct_count,
    'total_questions', question_count,
    'score_percent', score_percent,
    'coins_awarded', awarded_coins
  );
end;
$$;

create or replace function public.submit_homework(
  p_task_id uuid,
  p_answer text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  submission_id uuid;
  selected_reward integer;
  selected_answer_key text;
  submission_status text := 'pending';
  submission_feedback text;
  awarded_coins integer := 0;
begin
  if current_user_id is null then
    raise exception 'Uy vazifasini topshirish uchun hisobga kiring.';
  end if;

  select task.coin_reward, answer_key.correct_answer
  into selected_reward, selected_answer_key
  from public.learning_tasks as task
  left join public.learning_homework_answer_keys as answer_key
    on answer_key.task_id = task.id
  where task.id = p_task_id
    and task.task_type in ('homework', 'text')
    and task.is_published
    and public.can_access_learning_group(task.group_id);
  if not found then
    raise exception 'Uy vazifasi topilmadi yoki nashr qilinmagan.';
  end if;
  if p_answer is null
    or length(btrim(p_answer)) > 5000
    or (selected_answer_key is null and length(btrim(p_answer)) < 10)
    or (selected_answer_key is not null and length(btrim(p_answer)) < 1) then
    raise exception 'Javob uzunligi noto‘g‘ri.';
  end if;

  if selected_answer_key is not null then
    if lower(regexp_replace(btrim(p_answer), '[[:space:]]+', ' ', 'g'))
      = lower(regexp_replace(btrim(selected_answer_key), '[[:space:]]+', ' ', 'g')) then
      submission_status := 'approved';
    else
      submission_status := 'rejected';
      submission_feedback := 'Javob noto‘g‘ri. Yana urinib ko‘ring.';
    end if;
  end if;

  insert into public.homework_submissions (
    task_id, user_id, answer, status, feedback, reviewed_by, reviewed_at
  ) values (
    p_task_id,
    current_user_id,
    btrim(p_answer),
    submission_status,
    submission_feedback,
    case when selected_answer_key is null then null else current_user_id end,
    case when selected_answer_key is null then null else now() end
  )
  on conflict (task_id, user_id) do update
    set answer = excluded.answer,
        status = excluded.status,
        feedback = excluded.feedback,
        reviewed_by = excluded.reviewed_by,
        reviewed_at = excluded.reviewed_at,
        updated_at = now()
    where public.homework_submissions.status = 'rejected'
  returning id into submission_id;

  if submission_id is null then
    raise exception 'Bu uy vazifasi allaqachon topshirilgan yoki tekshirilmoqda.';
  end if;

  if submission_status = 'approved' then
    insert into public.student_coin_transactions (user_id, task_id, reason, amount)
    values (current_user_id, p_task_id, 'homework_approved', selected_reward)
    on conflict (user_id, task_id, reason) do nothing
    returning amount into awarded_coins;
    if not found then
      awarded_coins := 0;
    end if;
  end if;

  return jsonb_build_object(
    'submission_id', submission_id,
    'status', submission_status,
    'auto_checked', selected_answer_key is not null,
    'feedback', submission_feedback,
    'coins_awarded', awarded_coins
  );
end;
$$;

create or replace function public.review_homework(
  p_submission_id uuid,
  p_approved boolean,
  p_feedback text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  selected_submission public.homework_submissions%rowtype;
  reward integer := 0;
begin
  if current_user_id is null or not public.is_learning_reviewer() then
    raise exception 'Uy vazifasini faqat administrator yoki tasdiqlangan ustoz tekshirishi mumkin.';
  end if;
  if p_feedback is not null and length(p_feedback) > 1000 then
    raise exception 'Izoh 1000 belgidan oshmasligi kerak.';
  end if;

  select * into selected_submission
  from public.homework_submissions
  where id = p_submission_id
  for update;
  if not found or selected_submission.status <> 'pending' then
    raise exception 'Tekshiriladigan uy vazifasi topilmadi yoki allaqachon ko‘rib chiqilgan.';
  end if;

  update public.homework_submissions
  set status = case when p_approved then 'approved' else 'rejected' end,
      feedback = nullif(btrim(p_feedback), ''),
      reviewed_by = current_user_id,
      reviewed_at = now(),
      updated_at = now()
  where id = p_submission_id;

  if p_approved then
    insert into public.student_coin_transactions (user_id, task_id, reason, amount)
    select selected_submission.user_id, selected_submission.task_id, 'homework_approved', task.coin_reward
    from public.learning_tasks as task
    where task.id = selected_submission.task_id
    on conflict (user_id, task_id, reason) do nothing
    returning amount into reward;
    if not found then
      reward := 0;
    end if;
  end if;

  return jsonb_build_object(
    'status', case when p_approved then 'approved' else 'rejected' end,
    'coins_awarded', reward
  );
end;
$$;

drop function if exists public.redeem_coin_shop_item(text);
create or replace function public.redeem_coin_shop_item(p_item_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  item_name text;
  item_cost integer;
  earned_coins integer := 0;
  spent_coins integer := 0;
  redemption_id uuid;
begin
  if current_user_id is null then
    raise exception 'Coin do‘konidan xarid qilish uchun hisobga kiring.';
  end if;
  perform pg_advisory_xact_lock(hashtext(current_user_id::text));

  if p_item_key = 'pen' then
    item_name := 'Ruchka';
    item_cost := 10;
  elsif p_item_key = 'notebook' then
    item_name := 'Daftar';
    item_cost := 20;
  elsif p_item_key = 'paper_a4' then
    item_name := 'A4 qog‘oz';
    item_cost := 2;
  elsif p_item_key = 'stickers' then
    item_name := 'Nakleyka to‘plami';
    item_cost := 40;
  elsif p_item_key = 'course_discount' then
    item_name := 'Fanlar uchun 10% chegirma';
    item_cost := 300;
  else
    raise exception 'Noto‘g‘ri do‘kon mahsuloti.';
  end if;

  select coalesce(sum(amount), 0)
  into earned_coins
  from public.student_coin_transactions
  where user_id = current_user_id;

  select coalesce(sum(coin_cost), 0)
  into spent_coins
  from public.coin_shop_redemptions
  where user_id = current_user_id
    and status <> 'cancelled';

  if earned_coins - spent_coins < item_cost then
    raise exception 'Coin yetarli emas. Sizda % coin bor.', greatest(earned_coins - spent_coins, 0);
  end if;
  if p_item_key = 'course_discount' and exists (
    select 1
    from public.coin_shop_redemptions
    where user_id = current_user_id
      and item_key = 'course_discount'
      and status = 'pending'
  ) then
    raise exception 'Sizda foydalanilmagan 10%% chegirma kuponi mavjud.';
  end if;

  insert into public.coin_shop_redemptions (
    user_id, item_key, item_name, coin_cost
  ) values (
    current_user_id, p_item_key, item_name, item_cost
  )
  returning id into redemption_id;

  return jsonb_build_object(
    'redemption_id', redemption_id,
    'item_name', item_name,
    'coin_cost', item_cost,
    'balance', earned_coins - spent_coins - item_cost
  );
end;
$$;

revoke all on function public.create_learning_task(uuid, text, text, text, integer, jsonb, text, uuid, text) from public, anon;
revoke all on function public.submit_learning_quiz(uuid, jsonb) from public, anon;
revoke all on function public.submit_homework(uuid, text) from public, anon;
revoke all on function public.review_homework(uuid, boolean, text) from public, anon;
revoke all on function public.redeem_coin_shop_item(text) from public, anon;
grant execute on function public.create_learning_task(uuid, text, text, text, integer, jsonb, text, uuid, text) to authenticated;
grant execute on function public.submit_learning_quiz(uuid, jsonb) to authenticated;
grant execute on function public.submit_homework(uuid, text) to authenticated;
grant execute on function public.review_homework(uuid, boolean, text) to authenticated;
grant execute on function public.redeem_coin_shop_item(text) to authenticated;

alter table public.site_content enable row level security;
alter table public.course_lessons enable row level security;
alter table public.learning_tasks enable row level security;
alter table public.learning_homework_answer_keys enable row level security;
alter table public.learning_questions enable row level security;
alter table public.learning_answer_keys enable row level security;
alter table public.learning_quiz_attempts enable row level security;
alter table public.homework_submissions enable row level security;
alter table public.student_coin_transactions enable row level security;
alter table public.coin_shop_redemptions enable row level security;

drop policy if exists site_content_public_read on public.site_content;
create policy site_content_public_read
  on public.site_content for select to anon, authenticated
  using (true);
drop policy if exists site_content_admin_manage on public.site_content;
create policy site_content_admin_manage
  on public.site_content for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists course_lessons_public_read on public.course_lessons;
create policy course_lessons_public_read
  on public.course_lessons for select to anon, authenticated
  using (true);
drop policy if exists course_lessons_admin_manage on public.course_lessons;
create policy course_lessons_admin_manage
  on public.course_lessons for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_tasks_authenticated_read on public.learning_tasks;
drop policy if exists learning_tasks_public_read on public.learning_tasks;
create policy learning_tasks_public_read
  on public.learning_tasks for select to anon
  using (is_published and group_id is null);
create policy learning_tasks_authenticated_read
  on public.learning_tasks for select to authenticated
  using (
    (is_published and (select public.can_access_learning_group(group_id)))
    or (select public.is_learning_reviewer())
  );
drop policy if exists learning_tasks_admin_manage on public.learning_tasks;
create policy learning_tasks_admin_manage
  on public.learning_tasks for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_homework_answer_keys_admin_manage on public.learning_homework_answer_keys;
create policy learning_homework_answer_keys_admin_manage
  on public.learning_homework_answer_keys for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_questions_published_read on public.learning_questions;
drop policy if exists learning_questions_public_read on public.learning_questions;
create policy learning_questions_public_read
  on public.learning_questions for select to anon
  using (
    exists (
      select 1
      from public.learning_tasks as task
      where task.id = learning_questions.task_id
        and task.is_published
        and task.group_id is null
    )
  );
create policy learning_questions_published_read
  on public.learning_questions for select to authenticated
  using (
    exists (
      select 1 from public.learning_tasks as task
      where task.id = learning_questions.task_id
        and task.is_published
        and (select public.can_access_learning_group(task.group_id))
    )
    or (select public.is_learning_reviewer())
  );
drop policy if exists learning_questions_admin_manage on public.learning_questions;
create policy learning_questions_admin_manage
  on public.learning_questions for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_answer_keys_admin_manage on public.learning_answer_keys;
create policy learning_answer_keys_admin_manage
  on public.learning_answer_keys for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists learning_quiz_attempts_read_self_or_reviewer on public.learning_quiz_attempts;
create policy learning_quiz_attempts_read_self_or_reviewer
  on public.learning_quiz_attempts for select to authenticated
  using (user_id = auth.uid() or (select public.is_learning_reviewer()));

drop policy if exists homework_submissions_read_self_or_reviewer on public.homework_submissions;
create policy homework_submissions_read_self_or_reviewer
  on public.homework_submissions for select to authenticated
  using (user_id = auth.uid() or (select public.is_learning_reviewer()));

drop policy if exists student_coin_transactions_read_self_or_reviewer on public.student_coin_transactions;
create policy student_coin_transactions_read_self_or_reviewer
  on public.student_coin_transactions for select to authenticated
  using (user_id = auth.uid() or (select public.is_learning_reviewer()));

drop policy if exists coin_shop_redemptions_read_self on public.coin_shop_redemptions;
create policy coin_shop_redemptions_read_self
  on public.coin_shop_redemptions for select to authenticated
  using (user_id = auth.uid() or (select public.is_admin()));
drop policy if exists coin_shop_redemptions_admin_manage on public.coin_shop_redemptions;
create policy coin_shop_redemptions_admin_manage
  on public.coin_shop_redemptions for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists max_edu_lessons_public_read on storage.objects;
create policy max_edu_lessons_public_read
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'max-edu-lessons');
drop policy if exists max_edu_lessons_admin_insert on storage.objects;
create policy max_edu_lessons_admin_insert
  on storage.objects for insert to authenticated
  with check (bucket_id = 'max-edu-lessons' and (select public.is_admin()));
drop policy if exists max_edu_lessons_admin_update on storage.objects;
create policy max_edu_lessons_admin_update
  on storage.objects for update to authenticated
  using (bucket_id = 'max-edu-lessons' and (select public.is_admin()))
  with check (bucket_id = 'max-edu-lessons' and (select public.is_admin()));
drop policy if exists max_edu_lessons_admin_delete on storage.objects;
create policy max_edu_lessons_admin_delete
  on storage.objects for delete to authenticated
  using (bucket_id = 'max-edu-lessons' and (select public.is_admin()));

grant select on public.site_content, public.course_lessons,
  public.learning_tasks, public.learning_questions to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant insert, update, delete on public.course_lessons to authenticated;
grant insert, update, delete on public.coin_shop_redemptions to authenticated;
grant select on public.learning_tasks, public.learning_questions,
  public.learning_quiz_attempts, public.homework_submissions,
  public.student_coin_transactions, public.coin_shop_redemptions to authenticated;
grant insert, update, delete on public.learning_tasks,
  public.learning_questions, public.learning_answer_keys,
  public.learning_homework_answer_keys to authenticated;
revoke all on public.learning_answer_keys, public.learning_homework_answer_keys from anon, authenticated;
grant select, insert, update, delete on
  public.learning_answer_keys, public.learning_homework_answer_keys to authenticated;

-- Store the real Groq API key in Supabase Vault (never in this file or browser code):
-- select vault.create_secret('YOUR_GROQ_API_KEY', 'groq_api_key', 'MAX EDU AI');
create or replace function public.max_ai_answer(p_message text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  groq_api_key text;
  groq_response extensions.http_response;
  groq_result jsonb;
  answer text;
begin
  if auth.uid() is null then
    return jsonb_build_object('error', 'MAX AI ishlatish uchun tizimga kiring.');
  end if;

  if p_message is null or length(btrim(p_message)) = 0 or length(p_message) > 1000 then
    return jsonb_build_object('error', 'Savol 1 dan 1000 belgigacha bo‘lishi kerak.');
  end if;

  select secret.decrypted_secret
  into groq_api_key
  from vault.decrypted_secrets as secret
  where secret.name = 'groq_api_key'
  order by secret.updated_at desc
  limit 1;

  if groq_api_key is null or length(groq_api_key) = 0 then
    return jsonb_build_object('error', 'MAX AI sozlanmagan. Administrator Groq kalitini Vault’ga kiritsin.');
  end if;

  begin
    perform extensions.http_reset_curlopt();
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '7000');
    groq_response := extensions.http(
      row(
        'POST',
        'https://api.groq.com/openai/v1/chat/completions',
        array[
          extensions.http_header('Authorization', 'Bearer ' || groq_api_key),
          extensions.http_header('Content-Type', 'application/json')
        ],
        'application/json',
        jsonb_build_object(
          'model', 'llama-3.3-70b-versatile',
          'temperature', 0.4,
          'max_tokens', 350,
          'messages', jsonb_build_array(
            jsonb_build_object(
              'role', 'system',
              'content',
              'Sen MAX EDU o‘quv markazi saytining yordamchi assistanti MAX AIsan. ' ||
              'Faqat foydalanuvchining savoli, kurslar, testlar, uy vazifalari, coinlar, do‘kon va to‘lovlar ' ||
              'haqida aniq, qisqa va foydali o‘zbekcha javob ber. Kurs narxi 350 000 so‘m. ' ||
              'Yordam bera olmaydigan taxmin qilma.'
            ),
            jsonb_build_object('role', 'user', 'content', btrim(p_message))
          )
        )::text
      )::extensions.http_request
    );
    perform extensions.http_reset_curlopt();
  exception when others then
    perform extensions.http_reset_curlopt();
    raise log 'MAX AI Groq request failed: %', sqlerrm;
    return jsonb_build_object('error', 'MAX AIga ulanib bo‘lmadi. Keyinroq qayta urinib ko‘ring.');
  end;

  if groq_response.status = 401 then
    return jsonb_build_object('error', 'Groq API kaliti noto‘g‘ri yoki bekor qilingan.');
  end if;
  if groq_response.status = 429 then
    return jsonb_build_object('error', 'Groq so‘rov limiti tugadi. Biroz kutib qayta urinib ko‘ring.');
  end if;
  if groq_response.status < 200 or groq_response.status >= 300 then
    raise log 'MAX AI Groq returned HTTP status %', groq_response.status;
    return jsonb_build_object('error', 'MAX AI vaqtincha javob bera olmayapti.');
  end if;

  begin
    groq_result := groq_response.content::jsonb;
  exception when others then
    raise log 'MAX AI Groq returned invalid JSON';
    return jsonb_build_object('error', 'MAX AI noto‘g‘ri javob qaytardi.');
  end;

  answer := btrim(groq_result #>> '{choices,0,message,content}');
  if answer is null or answer = '' then
    return jsonb_build_object('error', 'MAX AI bo‘sh javob qaytardi.');
  end if;

  return jsonb_build_object('answer', answer);
end;
$$;

revoke all on function public.max_ai_answer(text) from public, anon, authenticated;
grant execute on function public.max_ai_answer(text) to authenticated;
