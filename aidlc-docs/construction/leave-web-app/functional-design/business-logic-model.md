# Business Logic Model: Unit 2 Leave web app

Any step that calls the API can end in the errors of section 2c, so only special cases are repeated here.

## Sign in

1. Send email and password (POST /auth/login).
2. 422: messages beside the fields. 401: WEB-6.
3. Success: keep the session for this tab. Open the wanted page if the role may see it, else the role's first page. A draft or return address of a different person is deleted first.

## Any call with a session

1. Add the token.
2. 401: delete the session, keep the return address and the apply draft, open Sign in (WEB-2).
3. Turn any other error into field messages, a form message or a page message (ERR-2 to ERR-6).

## Apply

1. Load leave types (GET /leave-types).
2. On each change of type or date: hide the count. When all three are chosen, ask for the preview (POST /leave-requests/preview) and give up on any older question (APP-1 to APP-7).
3. Send request: POST /leave-requests with everything typed. An empty field is left out, so the API names it.
4. 201: clear the draft, open My requests with "Request sent.".
5. 422: beside the fields. 409 (overlap or balance): beside the button. Everything stays typed.

## My requests

1. Read the list view from the page address; load GET /leave-requests with mine=true.
2. Filter, sort or page: change the address, load again (LST-1).
3. Cancel: ask in the row; Yes sends POST /leave-requests/{id}/cancel; the row takes the answer (REQ-2, REQ-3).
4. Download letter: GET /leave-requests/{id}/letter with the token, then hand the file to the browser (REQ-4).

## Decide

1. Load GET /approvals, with status=pending in the Pending view.
2. Show balance: GET /employees/{id}/balances for each year in the request's parts (DEC-5).
3. Approve or Reject: send the row's comment. Other rows and their typed comments are not touched.
4. 200: announce it, take the row out of the Pending view, load the page again quietly, move the focus (DEC-3).
5. 409: show the message in the row, and its present status from GET /leave-requests/{id} (ERR-8). 404: ERR-5.

## My balances, and an employee's balances

1. Load this year's balances; the answer names the year, which sets the choices: last, this and next year.
2. Show yearly, approved, pending, balance and available days per leave type.

## Leave types (HR)

1. Load this year's types; the answer names the year. Load next year's with year={next}.
2. Save one number: PUT /leave-types/{id}/entitlements/{year}. 409 names the employees (ADM-2).
3. Add a leave type with this year's yearly days: POST /leave-types, then load both years again.

## Employees and teams (HR)

1. Employees: load GET /employees by page; Search sends q (ADM-6).
2. Add: POST /employees. Edit: PATCH /employees/{id} with the changed fields only. The list then shows the saved person.
3. Teams: load GET /teams. For the manager choice, load every page of GET /employees and keep the line managers.
4. Add or edit a team: POST /teams or PATCH /teams/{id}. 409 (already leads a team, name taken) appears beside the button.

## All requests (HR)

As My requests, without mine=true, with the employee's name on each row and the filters of ADM-8. There is no Cancel; Download letter is there for approved requests.
