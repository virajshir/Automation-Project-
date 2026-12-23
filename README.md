# QA portfolio starter

## Run
    cd ledgerguard   # or carebridge
    npm install
    npx playwright install chromium
    npm test && npx playwright show-report

Docker: `docker compose up --build`

## Test strategy
| Risk | Layer | Covered by |
|---|---|---|
| Duplicate payment or approval | API | ledgerguard/tests/api.spec.ts |
| Tenant or patient data leak | API | tenant and stranger checks |
| Invalid state change | API | webhook and claim transitions |
| Broken key journey, accessibility | UI | ui.spec.ts |

- Entry: typecheck passes. Exit: all tests pass; review any retry pass as flaky.
- Isolation: unique tenant, slot or patient per test. Data is synthetic and in memory.

## Design decisions
Zero-dependency demo apps keep setup small. LedgerGuard uses fixtures and a client class.

## Known limits / next steps
Header-based identity is a demo, NOT real authentication. Not included yet: database, Kafka,
WireMock, Pact, Keycloak, FHIR, WebSockets, video, Allure, GitLab CI, merged shard reports,
page objects, traceability matrix, decision records and sample defect report.
