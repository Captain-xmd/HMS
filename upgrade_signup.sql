-- Run this ONLY if you already ran the first version of supabase_schema.sql.
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists approved boolean not null default false;
update public.profiles p set email = u.email from auth.users u where u.id = p.id;
update public.profiles set approved = true;  -- everyone who existed before stays approved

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

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and approved) $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and approved) $$;
