import { useState, type FormEvent } from 'react';
import { TextField } from './Field';
import styles from './NameSearch.module.css';
import { Button } from './parts';

/** Searches when Search or Enter is pressed (ADM-6). The text never goes in the page address. */
export function NameSearch({ onSearch }: { onSearch: (name: string) => void }) {
  const [typed, setTyped] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(typed.trim());
  };
  return (
    <form role="search" onSubmit={submit} className={styles.search}>
      <TextField
        label="Employee name"
        name="name"
        type="search"
        hint="Part of the name, in Bangla or English"
        value={typed}
        onChange={setTyped}
      />
      <Button type="submit">Search</Button>
    </form>
  );
}
