# Logical Components: Unit 1, API

CRM Module 1: Leads and Pipeline

## How a request passes through

```mermaid
flowchart TD
    R["Request"] --> L["Request log"]
    L --> H["Safe headers, allowed address, size limit"]
    H --> G1{"Signed in?"}
    G1 -->|"No"| E["Error filter"]
    G1 -->|"Yes"| G2{"Role allowed?"}
    G2 -->|"No"| E
    G2 -->|"Yes"| G3{"Lead visible?"}
    G3 -->|"No"| E
    G3 -->|"Yes"| V{"Fields valid?"}
    V -->|"No"| E
    V -->|"Yes"| C["Controller and service"]
    C --> D["Domain rules"]
    C --> T["Transaction"]
    T --> P[("PostgreSQL")]
    C -->|"Rule refused"| E
    C --> A["Answer"]
    E --> A
```

Text alternative: a request is logged, passes the safe headers, allowed address and size limit, and then the checks for sign-in, role, lead and fields, in that order. The service then asks the domain rules and works with PostgreSQL in a transaction. Any refusal goes through one error filter, which shapes the answer.

## Components

| Component | Purpose | Notes |
|---|---|---|
| Settings | Reads and checks the settings once, at start | Nothing else reads the environment |
| Clock | Gives now, the Dhaka date and the Waiting limit | Set to a fixed time in tests |
| Sign-in guard | Checks the token and reads the user | On every route by default |
| Role guard | Refuses salespeople on the owner's routes | Hand-over and the list of salespeople |
| Lead guard | Answers 404 unless the caller may see the lead | On every route with a lead id; also turns a malformed id into 404 |
| Field checks | Collect every wrong field into one 422 | Run after the guards |
| Error filter | Gives every error the approved shape | The only place that writes error answers |
| Sign-in limiter | Counts wrong tries for each email | In memory; see below |
| Database access | Connections, transactions and time limits | Up to 10 connections |
| Migration and seed commands | Prepare the database | Run before the API starts; the seed adds nothing if users already exist |
| Health check | Answers when the API can reach the database | Used by Docker |
| Log writer | Structured lines to the console | Docker keeps them |

## Sign-in limiter

- It keeps, for each email, the time of the first wrong try and the number of tries.
- An entry is dropped 15 minutes after its first wrong try, or on a correct sign-in.
- It holds at most 10,000 emails. When it is full, the oldest entry is dropped, so made-up emails cannot use up the memory.
- A restart clears it, and it works for one copy of the API. Both were approved.

## Components not used

| Component | Why |
|---|---|
| Queue or background job | Nothing happens later: Waiting is worked out on reading |
| Cache | Numbers must always be true, and the load is small |
| Circuit breaker | There are no outside services |
| Load balancer | There is one copy of the API |
