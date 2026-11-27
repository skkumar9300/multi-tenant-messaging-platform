# Multi-Tenant Messaging Platform API

A Next.js REST API implementation for the provided Node.js interview assignment. It uses Next.js Route Handlers, MySQL (`mysql2`), Zod validation, cursor pagination, idempotent provider webhooks, and automated unit tests. The API handlers are written in a straightforward `try/catch` + `db.query()` style, similar to a typical Next.js/MySQL route handler.

## 1. Requirements

- Node.js 20+
- MySQL 8+ (or compatible MySQL/MariaDB installation)
- npm

## 2. Install

```bash
npm install
```

## 3. Database setup

Create the database and tables by running `db/schema.sql` in MySQL.

Example with MySQL CLI:

```bash
mysql -u root -p < db/schema.sql
```

If you use XAMPP, start MySQL from the XAMPP Control Panel and run the SQL file in phpMyAdmin or MySQL CLI.

## 4. Environment variables

Copy `.env.example` to `.env.local` and update the values:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=messaging_platform
```

Do not commit `.env.local`.

## 5. Run

Development:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

The API will be available at `http://localhost:3000`.

## Code structure

- `app/api/.../route.js`: API request handlers using `db.query()` and `try/catch`.
- `app/lib/db.js`: shared MySQL connection pool and transaction helper.
- `app/lib/auth.js`: tenant-header verification for read APIs.
- `app/lib/validation.js`: request validation schemas.
- `app/lib/status.js`: webhook status transition rules.
- `db/schema.sql`: database tables and indexes.

## 6. API endpoints

### Health

`GET /health`

### Create message

`POST /api/v1/messages`

Body:

```json
{
  "tenantId": "tenant-a",
  "conversationId": "conv-100",
  "to": "+919876543210",
  "text": "Your Order has shipped"
}
```

The message starts with `QUEUED`.

### Get one message

`GET /api/v1/messages/:messageId`

Required header:

```text
x-tenant-id: tenant-a
```

The `x-tenant-id` header is checked by `app/lib/auth.js` and represents the authenticated tenant for this exercise. It is deliberately not an `verifyAdmin()` check: this assignment is a multi-tenant messaging API, not an admin dashboard. In production, tenant identity must come from verified authentication/token claims rather than being trusted directly from the caller.

### Get conversation messages

`GET /api/v1/conversations/:conversationId/messages?limit=20&cursor=...`

Required header:

```text
x-tenant-id: tenant-a
```

Pagination uses a stable cursor based on created_at and
message id. The query is ordered by created_at ASC,
id ASC, returning messages from oldest to newest.

The message ID acts as a tie-breaker when multiple
messages share the same timestamp.

The default limit is 20, with an allowed range of 1 to 100.
The response includes items, nextCursor, and hasMore.

### Provider webhook

`POST /api/v1/webhooks/provider`

Body:

```json
{
  "eventId": "evt-001",
  "messageId": "msg_123",
  "status": "DELIVERED",
  "occurredAt": "2026-10-16T08:30:00.000Z"
}
```

Allowed statuses:

- `SENT`
- `DELIVERED`
- `READ`
- `FAILED`


## 7. Idempotency

The provider_events table stores incoming webhook events.

A unique database constraint on event_id prevents
duplicate event records.

Repeated event IDs are ignored to prevent duplicate
business effects.

## 8. Status transition rules

Normal progression:

QUEUED -> SENT -> DELIVERED -> READ

Rules:

- Same status: no operation.
- Forward status: update the message.
- Forward status jumps are allowed.
- Lower-ranked statuses are ignored as out-of-order events.
- FAILED can be accepted from any other status.
- Once FAILED is accepted, it is terminal.
- Repeated events must not apply duplicate business effects.

Example:

Current status: READ
Incoming status: SENT
Final status: READ

Status ordering is based on status rank.

## 9. Unknown message IDs

If a webhook references an unknown message ID, the API returns `404` and the transaction is rolled back. The event is not stored because there is no valid message to associate it with.

## 10. Tenant isolation

Messages are always retrieved with both `tenant_id` and the requested resource ID/conversation ID. A valid message ID belonging to another tenant therefore behaves as not found.

The create-message endpoint receives `tenantId` in its body because that is how the assignment defines the payload. Read endpoints use `x-tenant-id` as the authenticated-tenant simulation.

## 11. Logging and secrets

The API does not log message text, authorization credentials, or database passwords. Errors are logged with a short diagnostic message. Production deployments should add structured logging and correlation IDs.

## 12. Automated tests

Run the automated tests:

    npm test

The project includes 10 automated unit tests using Vitest.

Status transition tests (6):

- SENT to DELIVERED.
- READ to SENT out-of-order protection.
- Terminal FAILED status.
- DELIVERED to FAILED.
- Repeated status handling.
- QUEUED to SENT.

Cursor pagination tests (4):

- Valid cursor creation and decoding.
- Invalid cursor rejection.
- Missing cursor handling.
- Cursor with missing message ID.

All 10 automated unit tests passed during local testing.

Additional manual API testing was performed using Postman,
including message creation, duplicate webhooks, tenant
isolation, database persistence, chronological pagination,
HTTP error responses, and production server testing.

## 13. Postman

Import:

```text
postman/messaging-platform.postman_collection.json
```

Recommended flow:

1. Health
2. Create Message
3. Copy the returned message ID into the `messageId` collection variable.
4. Send SENT webhook.
5. Send DELIVERED webhook.
6. Send READ webhook.
7. Send the same event ID again to verify idempotency.
8. Send an old SENT event after READ to verify out-of-order handling.
9. Get the message.
10. Get conversation messages.

## 14. Production trade-offs and limitations

This implementation deliberately keeps the assignment scope small:

- No real provider/WhatsApp integration.
- No external message broker.
- No authentication system; `x-tenant-id` simulates the authenticated tenant on read endpoints.
- No worker queue/retry/dead-letter system.
- No distributed locking beyond the MySQL transaction/row lock used by webhook processing.

For higher throughput, a production design could add a durable broker, separate webhook ingestion from processing, retry/backoff, dead-letter handling, metrics, correlation IDs, and a horizontally scalable database architecture.

## 15. Project structure

```text
app/
  api/
    v1/
      messages/
        route.js
        [messageId]/
          route.js
      conversations/
        [conversationId]/
          messages/
            route.js
      webhooks/
        provider/
          route.js
  health/
    route.js
  lib/
    auth.js
    cursor.js
    db.js
    errors.js
    id.js
    status.js
    validation.js

db/
  schema.sql

postman/
  messaging-platform.postman_collection.json

tests/
  cursor.test.js
  status.test.js

.env.example
.gitignore
jsconfig.json
next.config.mjs
package.json
package-lock.json
vitest.config.js
README.md



## 16. API response examples

### Successful message creation

```json
{
  "success": true,
  "message": "Message created successfully",
  "data": {
    "id": "msg_example",
    "tenantId": "tenant-a",
    "conversationId": "conv-100",
    "to": "+919876543210",
    "text": "Your Order has shipped",
    "status": "QUEUED",
    "createdAt": "2026-11-27 10:00:00.000000"
  }
}


### Successful webhook processing

```json
{
  "success": true,
  "message": "Webhook processed successfully",
  "data": {
    "duplicate": false,
    "eventId": "evt-001",
    "messageId": "msg_example",
    "currentStatus": "SENT",
    "statusUpdated": true,
    "reason": "forward_transition"
  }
}
```

### Duplicate webhook

```json
{
  "success": true,
  "message": "Duplicate event ignored",
  "data": {
    "duplicate": true,
    "eventId": "evt-001"
  }
}
```

### Health check

```json
{
  "success": true,
  "status": "healthy",
  "database": "connected"
}
```

### HTTP error codes

| Status | Description |
| --- | --- |
| 400 | Invalid payload, missing tenant header or invalid pagination |
| 404 | Message not found or cross-tenant access |
| 500 | Unexpected internal server error |
```

## 17. Database Export

- `db/schema.sql`: SQL schema for fresh database setup.
- `database-export/messaging_platform.sql`: Export of
  the locally tested MySQL database with sample data.