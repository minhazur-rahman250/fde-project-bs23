import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { answer, api } from '../api/client';
import { employeesQuery, teamsQuery } from '../api/queries';
import type { Employee, Role } from '../api/types';
import { SelectField, TextField } from '../components/Field';
import { FormPanel } from '../components/FormPanel';
import { NameSearch } from '../components/NameSearch';
import { useAnnounce } from '../components/notice';
import { Page, Panel } from '../components/Page';
import {
  Button,
  Cell,
  EmptyMessage,
  Failure,
  Loading,
  Pager,
  Submit,
  Table,
} from '../components/parts';
import { usePageInRange } from '../components/usePageInRange';
import { filled, useSending } from '../components/useSending';
import { ROLE_WORDS } from '../format/words';
import { readView } from '../lists/view';
import type { BalancesLinkState } from './BalancePages';

const FIELDS = ['name', 'email', 'password', 'role', 'team_id'];
const ROLES = Object.entries(ROLE_WORDS).map(([value, label]) => ({ value, label }));

interface Typed {
  name: string;
  email: string;
  password: string;
  role: Role | '';
  team: string;
}

/** A new employee. Empty fields are left out; the HR officer has no team (ADM-3). */
const newEmployee = ({ team, role, ...typed }: Typed) =>
  filled({
    ...typed,
    role: role as Role,
    team_id: (role === 'hr_officer' ? '' : team && Number(team)) as number,
  });

/** Only what changed. A person who becomes the HR officer leaves their team. */
function changesTo(person: Employee, { name, email, role, team }: Typed) {
  const teamId = role === 'hr_officer' ? null : Number(team) || null;
  return {
    ...(name !== person.name && { name }),
    ...(email !== person.email && { email }),
    ...(role && role !== person.role && { role }),
    ...(teamId !== (person.team?.id ?? null) && { team_id: teamId }),
  };
}

interface EmployeeFormProps {
  person: Employee | null;
  onSaved: (person: Employee) => void;
  onClose: () => void;
}

function EmployeeForm({ person, onSaved, onClose }: EmployeeFormProps) {
  const teams = useQuery(teamsQuery);
  const { form, busy, send, clear, errors, message } = useSending(FIELDS);
  const [typed, setTyped] = useState<Typed>({
    name: person?.name ?? '',
    email: person?.email ?? '',
    password: '',
    role: person?.role ?? '',
    team: String(person?.team?.id ?? ''),
  });
  const field = (key: keyof Typed, name: string = key) => ({
    name,
    value: typed[key],
    error: errors[name],
    onChange: (value: string) => {
      setTyped({ ...typed, [key]: value });
      clear(name);
    },
  });
  const save = () =>
    person
      ? answer(
          api.PATCH('/employees/{id}', {
            params: { path: { id: person.id } },
            body: changesTo(person, typed),
          }),
        )
      : answer(api.POST('/employees', { body: newEmployee(typed) }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(save, onSaved);
  };
  return (
    <FormPanel title={person ? `Edit ${person.name}` : 'Add an employee'}>
      <form ref={form} onSubmit={submit} noValidate>
        <TextField label="Name" hint="In Bangla or English" {...field('name')} />
        <TextField label="Email" type="email" {...field('email')} />
        {!person && (
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="8 to 72 characters. Tell the employee this password. It cannot be changed later."
            {...field('password')}
          />
        )}
        <SelectField label="Role" empty="Choose a role" choices={ROLES} {...field('role')} />
        {typed.role !== 'hr_officer' && (
          <SelectField
            label="Team"
            empty="Choose a team"
            choices={(teams.data ?? []).map((team) => ({ value: team.id, label: team.name }))}
            {...field('team', 'team_id')}
          />
        )}
        <Submit busy={busy} message={message} onCancel={onClose}>
          Save employee
        </Submit>
      </form>
    </FormPanel>
  );
}

function PersonRow({ person, onEdit }: { person: Employee; onEdit: () => void }) {
  const state: BalancesLinkState = { name: person.name };
  return (
    <tr>
      <Cell label="Name">{person.name}</Cell>
      <Cell label="Email">{person.email}</Cell>
      <Cell label="Role">{ROLE_WORDS[person.role]}</Cell>
      <Cell label="Team">{person.team?.name ?? 'None'}</Cell>
      <Cell label="Actions">
        <Button aria-label={`Edit ${person.name}`} onClick={onEdit}>
          Edit
        </Button>{' '}
        {person.role !== 'hr_officer' && (
          <Link
            to={`/employees/${person.id}/balances`}
            state={state}
            aria-label={`Balances of ${person.name}`}
            className="tall-link"
          >
            Balances
          </Link>
        )}
      </Cell>
    </tr>
  );
}

export function EmployeesPage() {
  const [address, setAddress] = useSearchParams();
  const { page } = readView(address);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Employee | 'new' | null>(null);
  const announce = useAnnounce();
  const queries = useQueryClient();
  const list = useQuery(employeesQuery(name, page));
  const open = (next: number, replace = false) =>
    void setAddress(next === 1 ? {} : { page: String(next) }, { replace });
  const beyond = usePageInRange(page, list.data, (last) => open(last, true));

  const saved = (person: Employee) => {
    setEditing(null);
    announce(`${person.name} is saved.`);
    void queries.invalidateQueries();
  };
  return (
    <Page title="Employees">
      <div>
        <Button kind="main" onClick={() => setEditing('new')}>
          Add an employee
        </Button>
      </div>
      {editing && (
        <EmployeeForm
          key={editing === 'new' ? 'new' : editing.id}
          person={editing === 'new' ? null : editing}
          onSaved={saved}
          onClose={() => setEditing(null)}
        />
      )}
      <Panel>
        <NameSearch
          onSearch={(text) => {
            setName(text);
            open(1);
          }}
        />
        {(list.isPending || beyond) && <Loading />}
        {list.isError && <Failure error={list.error} onRetry={() => void list.refetch()} />}
        {list.data?.total === 0 && (
          <EmptyMessage>
            <p role="status">{name ? `No employees match ${name}.` : 'No employees yet.'}</p>
          </EmptyMessage>
        )}
        {list.data && list.data.items.length > 0 && (
          <>
            <Table caption="Employees" columns={['Name', 'Email', 'Role', 'Team', 'Actions']}>
              {list.data.items.map((person) => (
                <PersonRow key={person.id} person={person} onEdit={() => setEditing(person)} />
              ))}
            </Table>
            <Pager page={page} total={list.data.total} unit="employee" onPage={open} />
          </>
        )}
      </Panel>
    </Page>
  );
}
