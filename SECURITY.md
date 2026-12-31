# Security & Privacy Architecture — MY 2027

## Core Principles

1. **Privacy by Default**: Journals, moods, dua entries, health logs, cycle records, and financial transactions are private by default and excluded from global search and Wrapped exports unless explicitly opted in.
2. **MongoDB access** is restricted to server routes. Planner sync checks the active access code and the authenticated account before reading or writing their shared snapshot. Admin routes manage access codes and support requests. The database operator can read stored snapshots. Keep the database URI server-side and restrict the application user to the application database.
3. **Optional Menstrual Cycle Isolation**: Disabled by default (`cycle: false`). Never assumed, clearly labeled as statistical estimates (not medical advice or contraception).
4. **Explicit AI Consent**: Separate per-module consent toggles (`core`, `journal`, `finance`, `health`, `spiritual`, `cycle`). The `/api/ai/plan` endpoint strips unconsented data server-side, validates outputs with Zod, never fabricates responses when unconfigured, and requires user preview & approval before mutating data.
5. **Local Privacy Lock**: Optional salted SHA-256 PIN lock (`PrivacyGate`) for journal, cycle, and dua sections inside the browser.
6. **Honest Security Claims**:
   - Future Letters are *delayed-display*, not cryptographically time-locked.
   - This build does **not** claim end-to-end encryption (E2EE) where it is not cryptographically implemented.
   - Sensitive data is never stored in audit logs (`audit_events` / local audit).
7. **HTTP Security Headers**: Configured in `next.config.ts` (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`).
8. **Data Ownership**: Users can export all data (JSON/CSV/ICS/print PDF) with granular sensitive-module toggles and delete local data at any time. Subscription expiry never locks users out of their existing records.
