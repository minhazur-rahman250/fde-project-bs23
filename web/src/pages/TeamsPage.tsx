import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { answer, api } from '../api/client';
import { lineManagersQuery, teamsQuery } from '../api/queries';
import type { Employee, Team } from '../api/types';
import { SelectField, TextField } from '../components/Field';
import { FormPanel } from '../components/FormPanel';
import { useAnnounce } from '../components/notice';
import { Page, Panel } from '../components/Page';
import { Button, Cell, EmptyMessage, Failure, Loading, Submit, Table } from '../components/parts';
import { filled, useSending } from '../components/useSending';

interface TeamFormProps {
  team: Team | null;
  managers: Employee[];
  onSaved: (team: Team) => void;
  onClose: () => void;
}

function TeamForm({ team, managers, onSaved, onClose }: TeamFormProps) {
  const { form, busy, send, clear, errors, message } = useSending(['name', 'manager_user_id']);
  const [name, setName] = useState(team?.name ?? '');
  const [manager, setManager] = useState(String(team?.manager.id ?? ''));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const managerId = manager && Number(manager);
    void send(
      () =>
        team
          ? answer(
              api.PATCH('/teams/{id}', {
                params: { path: { id: team.id } },
                body: {
                  ...(name !== team.name && { name }),
                  ...(managerId !== team.manager.id && { manager_user_id: managerId as number }),
                },
              }),
            )
          : answer(
              api.POST('/teams', {
                body: filled({ name, manager_user_id: managerId as number }),
              }),
            ),
      onSaved,
    );
  };
  return (
    <form ref={form} onSubmit={submit} noValidate>
      <TextField
        label="Name"
        name="name"
        value={name}
        error={errors.name}
        onChange={(value) => (setName(value), clear('name'))}
      />
      <SelectField
        label="Line manager"
        name="manager_user_id"
        empty={team ? undefined : 'Choose a line manager'}
        choices={managers.map((person) => ({
          value: person.id,
          label: `${person.name} (now in ${person.team?.name ?? 'no team'})`,
        }))}
        value={manager}
        error={errors.manager_user_id}
        onChange={(value) => (setManager(value), clear('manager_user_id'))}
      />
      <Submit busy={busy} message={message} onCancel={onClose}>
        Save team
      </Submit>
    </form>
  );
}

/** Waits for the line managers, so the form opens with the right choice picked. */
function TeamFormPanel(props: Omit<TeamFormProps, 'managers'>) {
  const managers = useQuery(lineManagersQuery);
  return (
    <FormPanel title={props.team ? `Edit ${props.team.name}` : 'Add a team'}>
      {managers.isPending && <Loading />}
      {managers.isError && (
        <Failure error={managers.error} onRetry={() => void managers.refetch()} />
      )}
      {managers.data && <TeamForm {...props} managers={managers.data} />}
    </FormPanel>
  );
}

export function TeamsPage() {
  const teams = useQuery(teamsQuery);
  const queries = useQueryClient();
  const announce = useAnnounce();
  const [editing, setEditing] = useState<Team | 'new' | null>(null);
  const saved = (team: Team) => {
    setEditing(null);
    announce(`${team.name} is saved.`);
    void queries.invalidateQueries();
  };
  return (
    <Page title="Teams">
      <p>
        To add a team for a new line manager, first add them to an existing team, then add their own
        team here.
      </p>
      <div>
        <Button kind="main" onClick={() => setEditing('new')}>
          Add a team
        </Button>
      </div>
      {editing && (
        <TeamFormPanel
          key={editing === 'new' ? 'new' : editing.id}
          team={editing === 'new' ? null : editing}
          onSaved={saved}
          onClose={() => setEditing(null)}
        />
      )}
      <Panel>
        {teams.isPending && <Loading />}
        {teams.isError && <Failure error={teams.error} onRetry={() => void teams.refetch()} />}
        {teams.data?.length === 0 && <EmptyMessage>No teams yet.</EmptyMessage>}
        {teams.data && teams.data.length > 0 && (
          <Table caption="Teams" columns={['Name', 'Line manager', 'Actions']}>
            {teams.data.map((team) => (
              <tr key={team.id}>
                <Cell label="Name">{team.name}</Cell>
                <Cell label="Line manager">{team.manager.name}</Cell>
                <Cell label="Actions">
                  <Button aria-label={`Edit ${team.name}`} onClick={() => setEditing(team)}>
                    Edit
                  </Button>
                </Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </Page>
  );
}
