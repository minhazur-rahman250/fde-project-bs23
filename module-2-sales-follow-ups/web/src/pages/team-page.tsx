import { Link } from 'react-router';
import { useNumbers } from '../api/queries.js';
import type { CallList, Numbers } from '../api/types.js';
import { LoadProblem, Loading, PageHeading } from '../components/parts.js';
import { writeView } from '../lib/views.js';
import { useWords } from '../words/words.js';

const COLUMNS = [
  { list: 'OVERDUE', field: 'overdue', text: 'overdueNow' },
  { list: 'DONE_THIS_WEEK', field: 'done', text: 'doneThisWeek' },
] as const;

/** A number that opens the calls behind it. */
function NumberLink({ list, count, of }: { list: CallList; count: number; of?: Numbers }) {
  const { t, number } = useWords();
  const name = of?.salesperson.name ?? t('everyone');
  const address = writeView({ list, salespersonId: of?.salesperson.id ?? null });
  return (
    <Link
      to={`/calls?${address.toString()}`}
      className="number"
      data-state={count > 0 ? list : undefined}
      aria-label={t('callsOf', { list: t(list), count: number(count), name })}
    >
      {number(count)}
    </Link>
  );
}

/** The manager's first page. */
export function TeamPage() {
  const { t } = useWords();
  const numbers = useNumbers();
  return (
    <>
      <div>
        <PageHeading>{t('team')}</PageHeading>
        <p className="quiet">{t('teamHint')}</p>
      </div>
      {numbers.data ? (
        <TeamNumbers rows={numbers.data} />
      ) : numbers.error ? (
        <LoadProblem error={numbers.error} retry={numbers.refetch} />
      ) : (
        <Loading />
      )}
    </>
  );
}

function TeamNumbers({ rows }: { rows: Numbers[] }) {
  const { t } = useWords();
  if (rows.length === 0) {
    return (
      <div className="card empty">
        <p>{t('noTeam')}</p>
        <Link to="/salespeople">{t('addSalesperson')}</Link>
      </div>
    );
  }
  return (
    <>
      <ul className="totals">
        {COLUMNS.map(({ list, field, text }) => (
          <li key={list} className="card" data-state={list}>
            <NumberLink list={list} count={rows.reduce((sum, row) => sum + row[field], 0)} />
            <span>{t(text)}</span>
          </li>
        ))}
      </ul>
      <div className="card">
        <table>
          <caption className="unseen">{t('team')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('SALESPERSON')}</th>
              {COLUMNS.map(({ list }) => (
                <th key={list} scope="col">
                  {t(list)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.salesperson.id} data-testid="team-row">
                <th scope="row">{row.salesperson.name}</th>
                {COLUMNS.map(({ list, field }) => (
                  <td key={list}>
                    <NumberLink list={list} count={row[field]} of={row} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
