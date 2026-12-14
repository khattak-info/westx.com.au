create extension if not exists pgcrypto;

create type public.user_role as enum (
  'applicant',
  'manager',
  'business_developer',
  'admin'
);

create type public.application_status as enum (
  'applied',
  'processing',
  'approved'
);

create type public.job_status as enum (
  'open',
  'assigned',
  'in_progress',
  'completed',
  'cancelled'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role public.user_role not null default 'applicant',
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null unique references public.profiles(id) on delete cascade,
  trade_type text not null,
  region text not null default 'Western Sydney' check (region = 'Western Sydney'),
  suburbs text[] not null default '{}',
  license_doc_path text not null,
  police_check_doc_path text not null,
  status public.application_status not null default 'applied',
  assigned_manager_id uuid references public.profiles(id) on delete set null,
  reviewed_by_admin_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  duration text not null,
  rate numeric(10, 2) not null check (rate > 0),
  area text not null,
  address text not null,
  client_phone text not null,
  attachment_path text,
  status public.job_status not null default 'open'
    check (status <> 'assigned' or assigned_applicant_id is not null),
  created_by_bd_id uuid not null references public.profiles(id) on delete restrict,
  assigned_manager_id uuid references public.profiles(id) on delete set null,
  assigned_applicant_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index applications_assigned_manager_id_idx
  on public.applications(assigned_manager_id);
create index jobs_created_by_bd_id_idx on public.jobs(created_by_bd_id);
create index jobs_assigned_manager_id_idx on public.jobs(assigned_manager_id);
create index jobs_assigned_applicant_id_idx on public.jobs(assigned_applicant_id);

create or replace function public.get_my_role()
returns public.user_role
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

revoke all on function public.get_my_role() from public, anon;
grant execute on function public.get_my_role() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), new.email),
    new.email,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'applicant'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger applications_set_updated_at
  before update on public.applications
  for each row execute procedure public.set_updated_at();

create trigger jobs_set_updated_at
  before update on public.jobs
  for each row execute procedure public.set_updated_at();

create or replace function public.validate_application_assignments()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status
    and not (
      (old.status = 'applied' and new.status = 'processing')
      or (old.status = 'processing' and new.status = 'approved')
    ) then
    raise exception 'Application status can only progress from applied to processing to approved';
  end if;
  if (select role from public.profiles where id = new.applicant_id) <> 'applicant' then
    raise exception 'Application owner must have applicant role';
  end if;
  if new.assigned_manager_id is not null
    and (select role from public.profiles where id = new.assigned_manager_id) <> 'manager' then
    raise exception 'Assigned user must have manager role';
  end if;
  if new.reviewed_by_admin_id is not null
    and (select role from public.profiles where id = new.reviewed_by_admin_id) <> 'admin' then
    raise exception 'Reviewer must have admin role';
  end if;
  return new;
end;
$$;

create trigger applications_validate_assignments
  before insert or update on public.applications
  for each row execute procedure public.validate_application_assignments();

create or replace function public.validate_job_assignments()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_role public.user_role;
  applicant_manager uuid;
begin
  caller_role := public.get_my_role();

  if (select role from public.profiles where id = new.created_by_bd_id)
    <> 'business_developer' then
    raise exception 'Job creator must be a business developer';
  end if;
  if new.assigned_manager_id is not null
    and (select role from public.profiles where id = new.assigned_manager_id) <> 'manager' then
    raise exception 'Assigned user must have manager role';
  end if;

  if new.assigned_applicant_id is not null then
    select assigned_manager_id
      into applicant_manager
      from public.applications
      where applicant_id = new.assigned_applicant_id
        and status = 'approved';
    if not found then
      raise exception 'Jobs can only be assigned to approved applicants';
    end if;
    if caller_role = 'manager' and applicant_manager <> auth.uid() then
      raise exception 'Managers can only assign their own applicants';
    end if;
    if caller_role = 'manager' and new.assigned_manager_id is distinct from auth.uid() then
      raise exception 'Manager assignment must remain with the current manager';
    end if;
  end if;
  return new;
end;
$$;

create trigger jobs_validate_assignments
  before insert or update on public.jobs
  for each row execute procedure public.validate_job_assignments();

alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.jobs enable row level security;

create policy "Profiles are visible to their owner and assigned teams"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.get_my_role()) = 'admin'
    or (
      (select public.get_my_role()) = 'manager'
      and exists (
        select 1 from public.applications a
        where a.applicant_id = profiles.id
          and a.assigned_manager_id = (select auth.uid())
      )
    )
    or (
      (select public.get_my_role()) = 'business_developer'
      and exists (
        select 1 from public.applications a
        where a.applicant_id = profiles.id and a.status = 'approved'
      )
    )
  );

create policy "Only admins can change profiles"
  on public.profiles for update to authenticated
  using ((select public.get_my_role()) = 'admin')
  with check ((select public.get_my_role()) = 'admin');

create policy "Applicants and assigned teams can read applications"
  on public.applications for select to authenticated
  using (
    applicant_id = (select auth.uid())
    or (select public.get_my_role()) = 'admin'
    or (
      (select public.get_my_role()) = 'manager'
      and assigned_manager_id = (select auth.uid())
    )
    or (select public.get_my_role()) = 'business_developer' and status = 'approved'
  );

create policy "Applicants can submit their own application"
  on public.applications for insert to authenticated
  with check (
    applicant_id = (select auth.uid())
    and status = 'applied'
    and region = 'Western Sydney'
    and assigned_manager_id is null
    and reviewed_by_admin_id is null
  );

create policy "Admins can review and assign applications"
  on public.applications for update to authenticated
  using ((select public.get_my_role()) = 'admin')
  with check ((select public.get_my_role()) = 'admin');

create policy "Users can read jobs in their remit"
  on public.jobs for select to authenticated
  using (
    (select public.get_my_role()) = 'admin'
    or created_by_bd_id = (select auth.uid())
    or assigned_applicant_id = (select auth.uid())
    or assigned_manager_id = (select auth.uid())
    or (
      (select public.get_my_role()) = 'manager'
      and exists (
        select 1 from public.applications a
        where a.applicant_id = jobs.assigned_applicant_id
          and a.assigned_manager_id = (select auth.uid())
      )
    )
  );

create policy "Business developers can create their own jobs"
  on public.jobs for insert to authenticated
  with check (
    created_by_bd_id = (select auth.uid())
    and (select public.get_my_role()) = 'business_developer'
    and status = 'open'
    and assigned_applicant_id is null
    and assigned_manager_id is null
  );

create policy "Job teams can update jobs in their remit"
  on public.jobs for update to authenticated
  using (
    (select public.get_my_role()) = 'admin'
    or (
      (select public.get_my_role()) = 'business_developer'
      and created_by_bd_id = (select auth.uid())
    )
    or (
      (select public.get_my_role()) = 'manager'
      and (
        assigned_manager_id = (select auth.uid())
        or exists (
          select 1 from public.applications a
          where a.applicant_id = jobs.assigned_applicant_id
            and a.assigned_manager_id = (select auth.uid())
        )
      )
    )
  )
  with check (
    (select public.get_my_role()) = 'admin'
    or (
      (select public.get_my_role()) = 'business_developer'
      and created_by_bd_id = (select auth.uid())
    )
    or (
      (select public.get_my_role()) = 'manager'
      and (
        assigned_manager_id = (select auth.uid())
        or exists (
          select 1 from public.applications a
          where a.applicant_id = jobs.assigned_applicant_id
            and a.assigned_manager_id = (select auth.uid())
        )
      )
    )
  );

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.applications to authenticated;
grant select, insert on public.jobs to authenticated;
grant update (status, assigned_manager_id, assigned_applicant_id)
  on public.jobs to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('applicant-docs', 'applicant-docs', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf']),
  ('job-attachments', 'job-attachments', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Applicants upload documents to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'applicant-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Applicants and admins read applicant documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'applicant-docs'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.get_my_role()) = 'admin'
    )
  );

create policy "Business developers upload their own job attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'job-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.get_my_role()) = 'business_developer'
  );

create policy "Job teams read authorised attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'job-attachments'
    and (
      (select public.get_my_role()) = 'admin'
      or exists (
        select 1 from public.jobs j
        where j.attachment_path = storage.objects.name
          and (
            j.created_by_bd_id = (select auth.uid())
            or j.assigned_applicant_id = (select auth.uid())
            or j.assigned_manager_id = (select auth.uid())
          )
      )
    )
  );
