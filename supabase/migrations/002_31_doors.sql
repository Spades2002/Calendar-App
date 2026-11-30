-- Extend calendars from 24 to 31 doors. Safe to run more than once.
alter table public.doors drop constraint if exists doors_door_number_check;
alter table public.doors add constraint doors_door_number_check check (door_number between 1 and 31);

create or replace function public.seed_calendar_doors()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.doors (calendar_id, door_number, content_type)
  select new.id, d, 'empty'
  from generate_series(1, 31) as d
  on conflict (calendar_id, door_number) do nothing;
  return new;
end;
$$;

-- Add the new doors to calendars that already exist
insert into public.doors (calendar_id, door_number, content_type)
select c.id, d, 'empty'
from public.calendars c cross join generate_series(25, 31) as d
on conflict (calendar_id, door_number) do nothing;
