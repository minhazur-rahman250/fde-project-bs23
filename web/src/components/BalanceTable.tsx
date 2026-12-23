import type { Balance } from '../api/types';
import { Cell, Table } from './parts';

interface BalanceTableProps {
  balances: Balance[];
  /** This leave type comes first. */
  firstTypeId?: number;
}

export function BalanceTable({ balances, firstTypeId }: BalanceTableProps) {
  const isFirst = (balance: Balance) => Number(balance.leave_type.id === firstTypeId);
  const ordered = [...balances].sort((a, b) => isFirst(b) - isFirst(a));
  return (
    <Table
      caption={`Days in ${balances[0]?.year}`}
      columns={['Leave type', 'Yearly', 'Approved', 'Pending', 'Balance', 'Available']}
    >
      {ordered.map((row) => (
        <tr key={row.leave_type.id}>
          <Cell label="Leave type">{row.leave_type.name}</Cell>
          <Cell label="Yearly">{row.yearly_days}</Cell>
          <Cell label="Approved">{row.approved}</Cell>
          <Cell label="Pending">{row.pending}</Cell>
          <Cell label="Balance">{row.balance}</Cell>
          <Cell label="Available">
            <strong>{row.available}</strong>
          </Cell>
        </tr>
      ))}
    </Table>
  );
}
