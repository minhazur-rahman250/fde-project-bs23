-- 10,000 invented leads for the speed check. Only for a database that is thrown away afterwards.
insert into leads (name, phone, source, note, amount_taka, step, lost_reason, salesperson_id, came_in_at, last_touched_at)
select
  (array['Rina', 'Nasrin', 'Tania', 'Mitu', 'Jamal', 'Hasan', 'নাসরিন', 'রিনা'])[1 + n % 8] || ' ' || n,
  '013' || lpad(n::text, 8, '0'),
  (array['PHONE', 'FACEBOOK', 'WEBSITE'])[1 + n % 3],
  'Invented lead for the speed check',
  1000 + n,
  (array['NEW', 'PROPOSAL_SENT', 'WON', 'LOST'])[1 + n % 4],
  case when n % 4 = 3 then 'TOO_EXPENSIVE' end,
  (select id from users where email = (array['karim@acme.test', 'sumi@acme.test'])[1 + (n / 4) % 2]),
  now() - n * interval '1 hour',
  now() - n * interval '1 hour'
from generate_series(1, 10000) as n;
analyze leads;
