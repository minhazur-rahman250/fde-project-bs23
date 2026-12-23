# Speed and Container Test Instructions

## Run

`make test-docker`, or `cd e2e && npm run browser && npm run test:docker`. Expected: 6 pass in about 2 minutes. It needs Docker, uses its own project and port 8088, and removes its containers, images and data afterwards. Run nothing heavy beside it.

It is not part of `make test` or GitHub Actions, because shared machines give unreliable times.

## Conditions

The containers together get 2 processors and 2 GB. The database holds the seed data and 1,000 more requests.

| Requirement | Limit | How it is measured |
|---|---|---|
| NFR-API-02 | 95% of calls within 500 ms | 20 people sign in and use the app within the same few seconds, 260 calls |
| NFR-API-03 | Letter within 3 seconds | 4 letters, the first one after start included |
| NFR-WEB-01 | Sign in usable within 3 seconds | 3 first visits at 1.6 Mbit/s, 150 ms delay and a 4 times slower processor |

The same run also checks caching and security headers (NFR-WEB-06, NFR-WEB-10), the web log (NFR-WEB-11), and that data survives new containers and is seeded once (NFR-API-07, NFR-API-22).
