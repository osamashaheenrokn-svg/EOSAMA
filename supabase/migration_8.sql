-- Qimmat Al-Hadara portal — migration 8: field-level change log for autosave.
-- Run in Supabase Dashboard → SQL Editor → New query → Run (after migration_7.sql).
--
-- Every insert, update and delete on the portal's data tables is recorded by a database
-- trigger, so nothing depends on the browser remembering to log it:
--   who (actor id + name), which table / record / project, which field, old value, new value, when.
-- An update writes one row per field that actually changed. Inserts and deletes write one row
-- with the whole record (field = '*').
-- Only admins can read the log (it can contain salaries and treasury figures). Nobody can write
-- to it directly; only the trigger does.
-- Safe to re-run.

create table if not exists public.change_log (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  actor_id uuid,
  actor_name text,
  table_name text not null,
  record_id text,
  project_id uuid,
  op text not null check (op in ('insert', 'update', 'delete')),
  field text not null,
  old_value jsonb,
  new_value jsonb
);

create index if not exists change_log_changed_at_idx on public.change_log (changed_at desc);
create index if not exists change_log_record_idx on public.change_log (table_name, record_id);
create index if not exists change_log_project_idx on public.change_log (project_id);

alter table public.change_log enable row level security;
drop policy if exists "change_log_select_admin" on public.change_log;
create policy "change_log_select_admin" on public.change_log for select to authenticated using (public.is_admin());
-- no insert/update/delete policies: clients cannot write or alter the log

create or replace function public.log_row_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_actor uuid := auth.uid();
  v_name text;
  v_project uuid;
  v_record text := v_row ->> 'id';
  k text;
begin
  select name into v_name from public.profiles where id = v_actor;
  begin
    v_project := case
      when tg_table_name = 'projects' then (v_row ->> 'id')::uuid
      else (v_row ->> 'project_id')::uuid
    end;
  exception when others then
    v_project := null;
  end;

  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_new) loop
      if k in ('updated_at') then continue; end if;
      if (v_old -> k) is distinct from (v_new -> k) then
        insert into public.change_log (actor_id, actor_name, table_name, record_id, project_id, op, field, old_value, new_value)
        values (v_actor, v_name, tg_table_name, v_record, v_project, 'update', k, v_old -> k, v_new -> k);
      end if;
    end loop;
  elsif tg_op = 'INSERT' then
    insert into public.change_log (actor_id, actor_name, table_name, record_id, project_id, op, field, old_value, new_value)
    values (v_actor, v_name, tg_table_name, v_record, v_project, 'insert', '*', null, v_new);
  else
    insert into public.change_log (actor_id, actor_name, table_name, record_id, project_id, op, field, old_value, new_value)
    values (v_actor, v_name, tg_table_name, v_record, v_project, 'delete', '*', v_old, null);
  end if;
  return null;
end;
$$;

-- Attach the trigger to every data table that exists (some were added outside these files).
do $$
declare
  t text;
begin
  foreach t in array array[
    'projects', 'project_team', 'updates', 'photos', 'custody_received', 'custody_spent', 'labor_costs', 'labor_payments',
    'staff', 'staff_payments', 'revenues', 'subcontractors', 'subcontractor_claims', 'subcontractor_payments',
    'project_phases', 'project_documents', 'project_drawings', 'qa_checklist',
    'treasury', 'treasury_deposits', 'treasury_withdrawals', 'company_settings', 'pending_approvals',
    'company_assets', 'asset_documents', 'company_tools', 'leads', 'quotations', 'profiles'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists log_changes on public.%I', t);
      execute format('create trigger log_changes after insert or update or delete on public.%I for each row execute function public.log_row_change()', t);
    end if;
  end loop;
end;
$$;
