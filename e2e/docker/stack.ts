import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PROJECT = 'acme-leave-test';

/** Runs docker compose on a project of its own; the app you use is never touched. */
export function compose(args: string[], input?: string): string {
  const files = ['-f', 'docker-compose.yml', '-f', 'e2e/docker/compose.yml'];
  return execFileSync('docker', ['compose', '-p', PROJECT, ...files, ...args], {
    cwd: root,
    input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
}

/** Answers one value from the database. */
export const query = (sql: string): string =>
  compose(
    ['exec', '-T', 'db', 'psql', '-U', 'acme', '-d', 'acme_leave', '-qtA', '-v', 'ON_ERROR_STOP=1'],
    sql,
  ).trim();

// 1,000 approved one-day requests on past working days, shared by everyone who can apply.
const REQUESTS = `
with days as (
  select d::date as day, row_number() over (order by d desc) as n
  from generate_series('2015-01-01'::date, '2025-12-31'::date, interval '1 day') d
  where extract(dow from d) between 0 and 4
), people as (
  select id, row_number() over (order by id) as n, count(*) over () as total
  from users where role <> 'hr_officer'
), saved as (
  insert into leave_requests
    (user_id, leave_type_id, start_date, end_date, working_days, reason, status, created_at)
  select p.id, 1, d.day, d.day, 1, 'Speed test', 'approved', d.day
  from generate_series(1, 1000) i
  join people p on p.n = i % p.total + 1
  join days d on d.n = i / p.total + 1
  returning id, start_date
), parts as (
  insert into request_parts (leave_request_id, year, working_days)
  select id, extract(year from start_date), 1 from saved
)
insert into decisions (leave_request_id, decider_user_id, outcome, decided_at)
select id, (select id from users where role = 'hr_officer' limit 1), 'approved', start_date
from saved;`;

export default function start(): () => void {
  const stop = () => void compose(['down', '-v', '--rmi', 'local']);
  try {
    compose(['up', '-d', '--build', '--wait']);
    query(REQUESTS);
  } catch (error) {
    stop();
    throw error;
  }
  return stop;
}
