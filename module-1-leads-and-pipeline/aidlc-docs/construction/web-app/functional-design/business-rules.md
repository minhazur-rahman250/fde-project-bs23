# Business Rules: Unit 2, Web App

CRM Module 1: Leads and Pipeline

The API decides every business rule. The web app checks no field itself: it sends the form, and shows the API's message beside each field that the API names. A rule is therefore written in one place only.

## Words on the screen

| Value | Label |
|---|---|
| NEW, PROPOSAL_SENT, WON, LOST | New, Proposal sent, Won, Lost |
| PHONE, FACEBOOK, WEBSITE | Phone, Facebook, Website |
| TOO_EXPENSIVE | Too expensive |
| CHOSE_ANOTHER_SHOP | Chose another shop |
| EVENT_CANCELLED | Event cancelled |
| NO_ANSWER | No answer |
| OTHER | Other |

## Formats

| Item | Rule | Example |
|---|---|---|
| Taka | ৳, a space, then the last three digits and groups of two | ৳ 1,40,000 |
| Date a lead came in | Dhaka date with the year | 2 Dec 2026 |
| Time in history | Dhaka date and 24-hour time; the year is added only for an earlier year | 3 Dec, 11:20 |
| Amount typed in a form | Commas and spaces are ignored, and Bangla digits are read as 0 to 9 | 1,40,000 becomes 140000 |

The computer's own time zone never changes a date.

## History sentences

| Entry | Sentence |
|---|---|
| Move | Karim moved Rina to Proposal sent, 3 Dec, 11:20 |
| Move to Lost | Karim moved Rina to Lost, 5 Dec, 16:10. Reason: Too expensive |
| Move to Lost, Other | Karim moved Rina to Lost, 5 Dec, 16:10. Reason: Moved abroad |
| Hand-over | Farhana gave Rina from Karim to Sumi, 9 Dec, 15:05 |

## What is shown to whom

| Part | Salesperson | Owner |
|---|---|---|
| Salesperson's name on a lead | Yes | Yes |
| Salesperson filter on the list | No | Yes |
| Salesperson choice on a new lead | No | Yes |
| Hand-over on an open lead | No | Yes |

| Lead's step | Actions shown |
|---|---|
| New | Edit, Proposal sent, Lost, and hand-over for the owner |
| Proposal sent | Edit, Won, Lost, and hand-over for the owner |
| Won or Lost | None. The page says "This lead is closed." |

The step actions come from the allowed steps the API sends, not from a list in the web app.

## Waiting

A Waiting lead shows the word Waiting in a bordered mark. Colour is never the only sign.

## Messages of the web app

| When | Message |
|---|---|
| The API cannot be reached | The app could not reach the server. Check the connection and try again. |
| A sign-in has ended | Your sign-in has ended. Sign in again. |
| No leads at all | No leads yet. Add your first enquiry. |
| No lead matches the search or filters | No leads match. |
| An address that does not exist | This page was not found. |
| A new lead is saved | Lead saved. |
| An edit is saved | Changes saved. |
| A lead has moved | Moved to Proposal sent. |
| A lead is handed over | Lead given to Sumi. |
| Before Won | Mark Rina as Won? A closed lead cannot be changed. |

Every other message is the API's own.
