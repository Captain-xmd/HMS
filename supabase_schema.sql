-- Luxury Hotel – Supabase schema. Run this once in: Supabase Dashboard > SQL Editor > New query

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'receptionist' check (role in ('admin','receptionist')),
  email text,
  approved boolean not null default false,
  created_at timestamptz default now()
);

-- Every new auth user gets a profile. The FIRST user ever created becomes admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean := not exists (select 1 from public.profiles);
begin
  insert into public.profiles (id, full_name, email, role, approved)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
          new.email,
          case when first_user then 'admin' else 'receptionist' end,
          first_user);   -- first user is admin and approved; everyone else waits for approval
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and approved) $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and approved) $$;

create table public.rooms (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  room_no text not null unique,
  type text not null default 'Single' check (type in ('Single','Double','Deluxe','Suite')),
  price numeric(12,2) not null default 0,
  status text not null default 'Available' check (status in ('Available','Occupied','Maintenance'))
);
create table public.guests (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  name text not null, phone text, id_no text, email text
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  guest_id uuid not null references public.guests(id),
  room_id uuid not null references public.rooms(id),
  check_in date not null, check_out date not null check (check_out > check_in),
  total numeric(12,2) not null default 0,
  status text not null default 'Reserved' check (status in ('Reserved','Checked-in','Checked-out','Cancelled')),
  created_on date not null default current_date
);
create table public.payments (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  method text not null default 'Cash' check (method in ('Cash','M-PESA','Card','Bank')),
  reference text,
  paid_on date not null default current_date
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  room text, item text, amount numeric(12,2) not null default 0,
  status text not null default 'Pending' check (status in ('Pending','Served','Paid')),
  order_date date not null default current_date
);
create table public.housekeeping (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  room text, task text, assigned text,
  status text not null default 'Pending' check (status in ('Pending','In progress','Done'))
);
create table public.staff (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  name text not null, role text, phone text, salary numeric(12,2) default 0
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
  expense_date date not null default current_date,
  category text, description text, amount numeric(12,2) not null default 0
);

-- Row Level Security: nobody can touch data unless signed in as hotel staff.
alter table public.profiles enable row level security;
create policy "read own or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "admin updates roles" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['rooms','guests','bookings','payments','orders','housekeeping'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "staff full access" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
  -- Staff records and expenses: admin only
  foreach t in array array['staff','expenses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admin only" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Sample rooms (delete if you do not want them)
insert into public.rooms (room_no, type, price) values
  ('101','Single',3500),('102','Single',3500),('201','Double',5500),
  ('202','Double',5500),('301','Deluxe',8000),('401','Suite',14000);
