-- Safe, additive migration: preserves all existing tables and records.
-- Run this on an existing Supabase project to make Contacted and Cancelled final.

create or replace function public.prevent_final_consultation_status_change()
returns trigger
language plpgsql
as $$
begin
  if old.status in ('Contacted', 'Cancelled') and new.status <> old.status then
    raise exception 'A finalized consultation request cannot change status.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists consultation_requests_final_status
  on public.consultation_requests;

create trigger consultation_requests_final_status
  before update of status on public.consultation_requests
  for each row execute function public.prevent_final_consultation_status_change();
