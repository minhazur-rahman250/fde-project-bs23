-- 10,000 invented deals with 30,000 quotations for the speed check. Only for a database that is
-- thrown away afterwards.
insert into deals (customer, phone, note, expected_amount, salesperson_id, created_at)
select
  (array['Green Hotel', 'Lake Office', 'Rina Karim', 'City Club', 'আদর্শ হোটেল', 'রিনা করিম'])[1 + n % 6] || ' ' || n,
  '013' || lpad(n::text, 8, '0'),
  'Invented deal for the speed check',
  60000,
  (select id from users where email = (array['rafiq@acme.test', 'mitu@acme.test'])[1 + n % 2]),
  now() - n * interval '1 hour'
from generate_series(1, 10000) as n;

-- Each deal has two rejected versions. Its third one waits, is sent, accepted, expired or cancelled.
with numbered as (
  select id, created_at, right(phone, 8)::int as n
  from deals
  where phone like '013%'
), planned as (
  select
    deal.id as deal_id,
    number,
    deal.created_at,
    case when number < 3 then 'REJECTED'
      else (array['WAITING', 'SENT', 'ACCEPTED', 'SENT', 'CANCELLED'])[1 + n % 5] end as status,
    case when number = 3 and n % 5 = 0 then 3 else 1 end as sofas,
    case when number = 3 and n % 5 = 1 then now() else deal.created_at end as sent_at
  from numbered as deal
  cross join generate_series(1, 3) as number
)
insert into quotations (deal_id, number, status, total, asked_at, sent_at, valid_until, closed_at, created_at)
select
  deal_id,
  number,
  status,
  sofas * 60000,
  case when status = 'WAITING' then created_at end,
  case when status <> 'WAITING' then sent_at end,
  case when status <> 'WAITING' then sent_at + interval '15 days' end,
  case when status not in ('WAITING', 'SENT') then created_at end,
  created_at
from planned;

insert into quotation_lines (quotation_id, position, product_id, name, price, quantity)
select quotations.id, 1, products.id, products.name, 60000, quotations.total / 60000
from quotations
join deals on deals.id = deal_id and phone like '013%'
join products on products.name = 'Sofa';

update deals
set
  stage = case latest.status
    when 'ACCEPTED' then 'WON' when 'CANCELLED' then 'LOST' else 'QUOTED' end,
  accepted_quotation_id = case when latest.status = 'ACCEPTED' then latest.id end,
  lost_reason = case when latest.status = 'CANCELLED' then 'Invented' end,
  closed_at = latest.closed_at
from quotations as latest
where latest.deal_id = deals.id and latest.number = 3 and deals.phone like '013%';

insert into history_entries (deal_id, quotation_id, actor_id, kind, amount, happened_at)
select deal_id, quotations.id, salesperson_id, 'QUOTATION_MADE', total, quotations.created_at
from quotations
join deals on deals.id = deal_id and phone like '013%';

analyze;
