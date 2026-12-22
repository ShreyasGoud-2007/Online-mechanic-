-- Online Mechanic (Hyderabad) — Supabase PostgreSQL Schema, RLS, Triggers & Seed Data

-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'mechanic', 'admin')),
  city text not null default 'Hyderabad',
  created_at timestamptz not null default now()
);

create table if not exists public.mechanics (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles (id) on delete set null,
  name text not null,
  phone text not null,
  area text not null,
  specialty text not null,
  vehicle_types text[] not null default array['2W', '4W'],
  experience_years integer not null default 3 check (experience_years >= 0),
  rating numeric(3, 2) not null default 4.50 check (rating >= 0 and rating <= 5),
  total_reviews integer not null default 0 check (total_reviews >= 0),
  is_available boolean not null default true,
  base_visit_fee integer not null default 299 check (base_visit_fee >= 0),
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  mechanic_id uuid references public.mechanics (id) on delete set null,
  vehicle_type text not null check (vehicle_type in ('2W', '4W')),
  vehicle_make text not null,
  vehicle_model text not null,
  vehicle_reg text not null,
  issue_category text not null,
  issue_description text not null default '',
  location_area text not null,
  location_address text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'in_progress', 'completed', 'cancelled')),
  estimated_price integer not null default 0 check (estimated_price >= 0),
  final_price integer check (final_price is null or final_price >= 0),
  scheduled_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  mechanic_id uuid not null references public.mechanics (id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_mechanics_area on public.mechanics (area);
create index if not exists idx_mechanics_available on public.mechanics (is_available);
create index if not exists idx_bookings_customer_id on public.bookings (customer_id);
create index if not exists idx_bookings_mechanic_id on public.bookings (mechanic_id);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_reviews_mechanic_id on public.reviews (mechanic_id);

-- ============================================================================
-- 2. TRIGGERS & HELPER FUNCTIONS
-- ============================================================================

-- Automatically update bookings.updated_at on row modification
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row
  execute function public.set_updated_at();

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
  if requested_role not in ('customer', 'mechanic', 'admin') then
    requested_role := 'customer';
  end if;

  insert into public.profiles (id, full_name, phone, role, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    requested_role,
    coalesce(new.raw_user_meta_data ->> 'city', 'Hyderabad')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Role helper for non-recursive RLS evaluation
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.mechanics enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;

-- PROFILES POLICIES
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (
    id = auth.uid()
    or public.current_user_role() = 'admin'
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (
    id = auth.uid()
    or public.current_user_role() = 'admin'
  );

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (
    id = auth.uid()
    or public.current_user_role() = 'admin'
  )
  with check (
    id = auth.uid()
    or public.current_user_role() = 'admin'
  );

-- MECHANICS POLICIES
drop policy if exists "mechanics_select_all" on public.mechanics;
create policy "mechanics_select_all"
  on public.mechanics for select
  using (true);

drop policy if exists "mechanics_insert_admin" on public.mechanics;
drop policy if exists "mechanics_insert_own_or_admin" on public.mechanics;
create policy "mechanics_insert_own_or_admin"
  on public.mechanics for insert
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'mechanic'
      and profile_id = auth.uid()
    )
  );

drop policy if exists "mechanics_update_own_or_admin" on public.mechanics;
create policy "mechanics_update_own_or_admin"
  on public.mechanics for update
  using (
    profile_id = auth.uid()
    or public.current_user_role() = 'admin'
  )
  with check (
    profile_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

drop policy if exists "mechanics_delete_admin" on public.mechanics;
create policy "mechanics_delete_admin"
  on public.mechanics for delete
  using (public.current_user_role() = 'admin');

-- BOOKINGS POLICIES
drop policy if exists "bookings_select_role_scoped" on public.bookings;
create policy "bookings_select_role_scoped"
  on public.bookings for select
  using (
    customer_id = auth.uid()
    or public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'mechanic'
      and (
        (status = 'pending' and mechanic_id is null)
        or mechanic_id in (
          select id from public.mechanics where profile_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "bookings_insert_customer_or_admin" on public.bookings;
create policy "bookings_insert_customer_or_admin"
  on public.bookings for insert
  with check (
    (customer_id = auth.uid() and public.current_user_role() in ('customer', 'admin'))
    or public.current_user_role() = 'admin'
  );

drop policy if exists "bookings_update_role_scoped" on public.bookings;
create policy "bookings_update_role_scoped"
  on public.bookings for update
  using (
    public.current_user_role() = 'admin'
    or customer_id = auth.uid()
    or (
      public.current_user_role() = 'mechanic'
      and (
        (status = 'pending' and mechanic_id is null)
        or mechanic_id in (
          select id from public.mechanics where profile_id = auth.uid()
        )
      )
    )
  )
  with check (
    public.current_user_role() = 'admin'
    or customer_id = auth.uid()
    or (
      public.current_user_role() = 'mechanic'
      and mechanic_id in (
        select id from public.mechanics where profile_id = auth.uid()
      )
    )
  );

drop policy if exists "bookings_delete_admin" on public.bookings;
create policy "bookings_delete_admin"
  on public.bookings for delete
  using (public.current_user_role() = 'admin');

-- REVIEWS POLICIES
drop policy if exists "reviews_select_all" on public.reviews;
create policy "reviews_select_all"
  on public.reviews for select
  using (true);

drop policy if exists "reviews_insert_customer_completed_booking" on public.reviews;
create policy "reviews_insert_customer_completed_booking"
  on public.reviews for insert
  with check (
    customer_id = auth.uid()
    and exists (
      select 1
      from public.bookings b
      where b.id = booking_id
        and b.customer_id = auth.uid()
        and b.status = 'completed'
    )
  );

drop policy if exists "reviews_update_admin" on public.reviews;
create policy "reviews_update_admin"
  on public.reviews for update
  using (public.current_user_role() = 'admin');

drop policy if exists "reviews_delete_admin" on public.reviews;
create policy "reviews_delete_admin"
  on public.reviews for delete
  using (public.current_user_role() = 'admin');

-- ============================================================================
-- 4. SEED DATA — 5 HYDERABAD MECHANICS
-- ============================================================================

insert into public.mechanics (
  name,
  phone,
  area,
  specialty,
  vehicle_types,
  experience_years,
  rating,
  total_reviews,
  is_available,
  base_visit_fee,
  latitude,
  longitude
)
select * from (
  values
    (
      'Ramesh Goud Auto Works',
      '+91 98480 11223',
      'Madhapur',
      'Engine Diagnostics & Periodic Service',
      array['2W', '4W']::text[],
      8,
      4.85,
      142,
      true,
      299,
      17.4483,
      78.3915
    ),
    (
      'Sri Sai Roadside Rescue',
      '+91 98490 22334',
      'Gachibowli',
      'Battery Jumpstart, Alternator & Electricals',
      array['4W']::text[],
      6,
      4.75,
      98,
      true,
      349,
      17.4401,
      78.3489
    ),
    (
      'Kukatpally PitStop Garage',
      '+91 99081 33445',
      'Kukatpally',
      'Two-Wheeler Tuning, Brakes & Clutch',
      array['2W']::text[],
      10,
      4.90,
      215,
      true,
      199,
      17.4948,
      78.3996
    ),
    (
      'Deccan Luxury & AC Care',
      '+91 97012 44556',
      'Banjara Hills',
      'Car AC Repair, Suspension & Brake Overhaul',
      array['4W']::text[],
      12,
      4.80,
      176,
      true,
      399,
      17.4156,
      78.4347
    ),
    (
      'Kondapur Express Mechanics',
      '+91 96523 55667',
      'Kondapur',
      'Puncture Repair, Towing & Emergency Breakdown',
      array['2W', '4W']::text[],
      5,
      4.65,
      64,
      true,
      249,
      17.4622,
      78.3568
    )
) as seed(
  name,
  phone,
  area,
  specialty,
  vehicle_types,
  experience_years,
  rating,
  total_reviews,
  is_available,
  base_visit_fee,
  latitude,
  longitude
)
where not exists (
  select 1 from public.mechanics m where m.area = seed.area and m.name = seed.name
);

-- ============================================================================
-- 5. LIVE GPS TRACKING & REAL-TIME CHAT MIGRATION
-- ============================================================================

alter table public.bookings
  add column if not exists customer_lat double precision,
  add column if not exists customer_lng double precision,
  add column if not exists mechanic_lat double precision,
  add column if not exists mechanic_lng double precision;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_booking_id on public.messages (booking_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "messages_select_booking_participants" on public.messages;
create policy "messages_select_booking_participants"
  on public.messages for select
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.bookings b
      left join public.mechanics m on m.id = b.mechanic_id
      where b.id = booking_id
        and (b.customer_id = auth.uid() or m.profile_id = auth.uid())
    )
  );

drop policy if exists "messages_insert_booking_participants" on public.messages;
create policy "messages_insert_booking_participants"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and (
      public.current_user_role() = 'admin'
      or exists (
        select 1 from public.bookings b
        left join public.mechanics m on m.id = b.mechanic_id
        where b.id = booking_id
          and (b.customer_id = auth.uid() or m.profile_id = auth.uid())
      )
    )
  );
