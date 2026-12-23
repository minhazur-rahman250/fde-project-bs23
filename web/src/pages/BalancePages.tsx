import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { balancesQuery } from '../api/queries';
import { BalanceTable } from '../components/BalanceTable';
import { SelectField } from '../components/Field';
import { Page, Panel } from '../components/Page';
import { EmptyMessage, Failure, Loading } from '../components/parts';

const BACK = { to: '/employees', label: 'Back to Employees' };

/** The years come from the API's answer, never from the device's clock. */
function Balances({ employeeId }: { employeeId?: number }) {
  const [year, setYear] = useState<number>();
  const thisYears = useQuery(balancesQuery(employeeId));
  const shown = useQuery(balancesQuery(employeeId, year));
  const thisYear = thisYears.data?.[0]?.year;
  const back = employeeId === undefined ? undefined : BACK;
  return (
    <Panel>
      {thisYear !== undefined && (
        <SelectField
          label="Year"
          name="year"
          choices={[thisYear - 1, thisYear, thisYear + 1].map((y) => ({ value: y, label: `${y}` }))}
          value={String(year ?? thisYear)}
          onChange={(value) => setYear(value === `${thisYear}` ? undefined : Number(value))}
        />
      )}
      {shown.isPending && <Loading />}
      {shown.isError && (
        <Failure error={shown.error} onRetry={() => void shown.refetch()} back={back} />
      )}
      {shown.data?.length === 0 && <EmptyMessage>No leave types yet.</EmptyMessage>}
      {shown.data && shown.data.length > 0 && <BalanceTable balances={shown.data} />}
    </Panel>
  );
}

export const MyBalancesPage = () => (
  <Page title="My balances">
    <Balances />
  </Page>
);

export interface BalancesLinkState {
  name?: string;
}

export function EmployeeBalancesPage() {
  const id = Number(useParams().id);
  // The name comes with the link; after a reload the page does without it.
  const { name } = (useLocation().state ?? {}) as BalancesLinkState;
  return (
    <Page title={name ? `Balances of ${name}` : 'Employee balances'}>
      <Balances employeeId={id} />
      <p>
        <Link to={BACK.to}>{BACK.label}</Link>
      </p>
    </Page>
  );
}
