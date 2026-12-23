-- 10,000 invented leads with 30,000 calls for the speed check. Only for a database that is thrown
-- away afterwards.
insert into leads (name, phone, note, salesperson_id, created_at)
select
  (array['Green School', 'Lake Office', 'Rina Boutique', 'City Club', 'আদর্শ স্কুল', 'রিনা বুটিক'])[1 + n % 6] || ' ' || n,
  '013' || lpad(n::text, 8, '0'),
  'Invented lead for the speed check',
  (select id from users where email = (array['jamil@acme.test', 'sumi@acme.test'])[1 + n % 2]),
  now() - n * interval '1 hour'
from generate_series(1, 10000) as n;

-- Each lead has a call done, a second one that is overdue for every tenth lead and otherwise
-- cancelled, and one to come. Every call has a minute of its own.
with numbered as (
  select id, salesperson_id, right(phone, 8)::int as n
  from leads
  where phone like '013%'
), planned as (
  select
    lead.id,
    lead.salesperson_id,
    n,
    date_trunc('minute', now()) + due.after as due_at,
    due.state
  from numbered as lead
  cross join lateral (
    values
      ('DONE', n * interval '-10 minutes'),
      (case when n % 10 < 2 then 'PLANNED' else 'CANCELLED' end, n * interval '-11 minutes'),
      ('PLANNED', n * interval '12 minutes')
  ) as due (state, after)
)
insert into calls (lead_id, salesperson_id, kind, due_at, note, state, outcome, finished_at)
select
  id,
  salesperson_id,
  'CALL',
  due_at,
  'Invented call for the speed check',
  state,
  case when state <> 'PLANNED' then 'Invented' end,
  case when state <> 'PLANNED' then due_at end
from planned;

insert into history_entries (lead_id, call_id, actor_id, kind, happened_at, call_kind, due_at, words)
select lead_id, id, salesperson_id, 'CALL_PLANNED', now(), kind, due_at, note
from calls
where note like 'Invented%';

analyze;
