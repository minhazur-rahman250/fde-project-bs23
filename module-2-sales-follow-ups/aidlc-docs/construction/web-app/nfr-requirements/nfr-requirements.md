# Unit 2 Web App: NFR Requirements

| ID | Requirement | Checked by |
|---|---|---|
| NW1 | The first page is ready within 3 seconds on slow 4G with a processor four times slower | Timed run |
| NW2 | Code and styles are at most 200 KB compressed | Every build |
| NW3 | Every page works at 360 pixels wide without scrolling sideways | Browser test |
| NW4 | Every page works with the keyboard alone, and axe finds no WCAG 2.2 AA problem, in both languages | Browser test |
| NW5 | The main flows work in Chromium, Firefox and WebKit | Browser test |
| NW6 | Pages are served with a strict content security policy, HSTS, nosniff, no framing and no referrer | Browser test and command |
| NW7 | Nothing about people is written to the console, and no text is put on a page as HTML | Linter |
| NW8 | A page with a fault shows a way back, not a blank screen or a technical message | Test |
| NW9 | Lines tested at least 80 percent; complexity at most 15; under 5 percent copied code | Commands |
| NW10 | Exact versions, lock file, no known high or critical vulnerability | Commands |

## Security Compliance

| Rule | Answer in this unit |
|---|---|
| SECURITY-04 | NW6 |
| SECURITY-05 | The API checks every value; React writes text safely |
| SECURITY-08 | The API decides access; the web app only hides what would be refused |
| SECURITY-10 | NW10 |
| SECURITY-12 | The token lives in the tab, and signing out ends the session on the server |
| SECURITY-13 | No script or font comes from another site |
| SECURITY-15 | NW8 |

Other rules belong to Unit 1. The property-based rules are met by business-logic-model.md and fast-check.
