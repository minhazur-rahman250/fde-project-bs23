# Requirements Clarification Questions

Your answers are consistent with each other. Three points are still ambiguous, and each one changes the data model or the roles.

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

---

## Ambiguity 1: The managing director as a user
In Q8 you said the managing director decides the HR officer's leave. The brief lists only employees, eight line managers and one HR officer, so the managing director is a new person in the system.

### Clarification Question 1
How does the managing director take part in the system?

A) The managing director has a login with a "director" role. They see and decide only the HR officer's requests, and never apply for leave themselves.
B) Option A, and the managing director can also read every request and balance (like HR, read-only).
C) No director login. The HR officer's requests are approved by an admin action, recorded with the managing director as the decider.
X) Other (please describe after [Answer]: tag below)

[Answer]: no need to follow this question anymore. just stay with the answer. I change that in the verification.

## Ambiguity 2: What "set allocations" means
In Q6 (C) and Q7 you said HR sets leave types and allocations. It isn't clear whether HR sets one yearly entitlement for each leave type, or a separate number for each employee.

### Clarification Question 2
What can HR set?

A) One default number of days per leave type per year, which applies to every employee
B) Option A, plus an override of the days for a single employee in a given year (for example, a new joiner gets fewer days)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Ambiguity 3: Changing an allocation for the current year
The balance must never go below zero. When HR lowers the days for a year that is already in use, some employees may have used or reserved more days than the new number allows.

### Clarification Question 3
What happens when HR changes the days for the current year?

A) The change applies at once to everyone's current-year balance. Any change that would put an employee below what they have already used or reserved (approved plus pending) is refused, with an error naming those employees.
B) Changes apply only from the next year. The current year's balances are never changed.
X) Other (please describe after [Answer]: tag below)

[Answer]: A
