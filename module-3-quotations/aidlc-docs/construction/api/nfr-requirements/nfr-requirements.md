# Unit 1 API: NFR Requirements

| ID | Requirement | Checked by |
|---|---|---|
| N1 | 95 of 100 list, search and number requests answer within 300 ms with 10,000 deals and 30,000 quotations, for 20 people at once | Timed run |
| N2 | A query or a wait for a lock ends after 5 seconds, and a lost connection is replaced | Test on a real server |
| N3 | The API waits up to 30 seconds for its database when it starts, and refuses to start with a wrong setting, naming it without showing its value | Test |
| N4 | A body over 100 KB is refused; every list has at most 100 items a page | Test |
| N5 | Every connection to the database is encrypted, and its certificate is checked | Test and inspection |
| N6 | The API's database user can read, add and change what it needs. It cannot change history or alter tables, and it can delete only lines of quotations | Test |
| N7 | Every route needs a sign-in unless it is marked public; tokens are checked for signature, end, issuer, audience and session | Test |
| N8 | Logs are JSON with time, level, request id and message, and hold no personal data; security events have fixed names | Test |
| N9 | Unexpected errors answer 500 without detail, and nothing half done stays saved | Test |
| N10 | Lines tested at least 80 percent; complexity at most 15; under 5 percent copied code | Commands |
| N11 | No known high or critical vulnerability; exact versions; lock file; an SBOM command | Commands |
| N12 | Generated tests run in every test run and print their seed when they fail | Command |

## Security Compliance

| Rule | Answer in this unit |
|---|---|
| SECURITY-01 | N5. Encryption of the disk is an accepted exception (requirements.md, section 7) |
| SECURITY-03, 14 | N8. A central log service, alerts and 90 days are accepted exceptions |
| SECURITY-05 | N4 and input checks on every field |
| SECURITY-06 | N6 |
| SECURITY-08 | N7, and the web app's address is the only one browsers may call from |
| SECURITY-09 | N3 and N9. No documentation page is served, and no setting has a default password |
| SECURITY-10 | N11 |
| SECURITY-12 | Sessions, two-step sign-in, the limit on tries and the password list |
| SECURITY-15 | N2 and N9 |
| SECURITY-02, 04, 07, 11, 13 | Infrastructure and design stages |

## Property-Based Testing Compliance

PBT-08 and PBT-09 are met by N12 and fast-check. PBT-10: every business rule also has fixed examples.
