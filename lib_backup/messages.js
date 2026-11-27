import { ApiError } from './errors';
import { createId } from '../app/lib/id';
import { encodeCursor, decodeCursor } from './cursor';
import { getDb, withTransaction } from './db';
import { evaluateStatusTransition } from './status';

export async function createMessage(input) {
  const db = getDb();
  const id = createId('msg');
  await db.execute(
    `INSERT INTO messages (id, tenant_id, conversation_id, recipient, text, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'QUEUED', UTC_TIMESTAMP(6))`,
    [id, input.tenantId, input.conversationId, input.to, input.text]
  );

  const [rows] = await db.execute(
    `SELECT id, tenant_id AS tenantId, conversation_id AS conversationId,
            recipient AS \`to\`, text, status, created_at AS createdAt,
            sent_at AS sentAt, delivered_at AS deliveredAt,
            read_at AS readAt, failed_at AS failedAt
     FROM messages WHERE id = ? AND tenant_id = ?`,
    [id, input.tenantId]
  );

  return rows[0];
}

export async function getMessage(messageId, tenantId) {
  const [rows] = await getDb().execute(
    `SELECT id, tenant_id AS tenantId, conversation_id AS conversationId,
            recipient AS \`to\`, text, status, created_at AS createdAt,
            sent_at AS sentAt, delivered_at AS deliveredAt,
            read_at AS readAt, failed_at AS failedAt
     FROM messages WHERE id = ? AND tenant_id = ?`,
    [messageId, tenantId]
  );

  if (!rows[0]) throw new ApiError(404, 'Message not found');
  return rows[0];
}

export async function listConversationMessages({ conversationId, tenantId, limit, cursor }) {
  const decoded = decodeCursor(cursor);
  const params = [tenantId, conversationId];
  let cursorSql = '';

  if (decoded) {
    cursorSql = `AND (created_at < ? OR (created_at = ? AND id < ?))`;
    params.push(decoded.createdAt, decoded.createdAt, decoded.id);
  }

  params.push(limit + 1);

  const [rows] = await getDb().execute(
    `SELECT id, tenant_id AS tenantId, conversation_id AS conversationId,
            recipient AS \`to\`, text, status, created_at AS createdAt,
            sent_at AS sentAt, delivered_at AS deliveredAt,
            read_at AS readAt, failed_at AS failedAt
     FROM messages
     WHERE tenant_id = ? AND conversation_id = ? ${cursorSql}
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    params
  );

  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const nextCursor = hasMore
    ? encodeCursor(items[items.length - 1].createdAt, items[items.length - 1].id)
    : null;

  return { items, nextCursor, hasMore };
}

export async function processProviderWebhook(input) {
  return withTransaction(async (connection) => {
    const [existingEvents] = await connection.execute(
      `SELECT id, event_id AS eventId, message_id AS messageId, status, occurred_at AS occurredAt
       FROM provider_events WHERE event_id = ? LIMIT 1`,
      [input.eventId]
    );

    if (existingEvents[0]) {
      return { duplicate: true, event: existingEvents[0] };
    }

    const [messages] = await connection.execute(
      `SELECT id, tenant_id AS tenantId, status
       FROM messages WHERE id = ? FOR UPDATE`,
      [input.messageId]
    );

    if (!messages[0]) {
      throw new ApiError(404, 'Message not found for webhook event');
    }

    const message = messages[0];
    const eventRecordId = createId('pev');

    await connection.execute(
      `INSERT INTO provider_events
       (id, event_id, message_id, status, occurred_at, created_at)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(6))`,
      [eventRecordId, input.eventId, input.messageId, input.status, input.occurredAt]
    );

    const transition = evaluateStatusTransition(message.status, input.status);

    if (transition.action === 'UPDATE') {
      const timestampColumn = {
        SENT: 'sent_at',
        DELIVERED: 'delivered_at',
        READ: 'read_at',
        FAILED: 'failed_at'
      }[transition.nextStatus];

      await connection.execute(
        `UPDATE messages SET status = ?, ${timestampColumn} = ? WHERE id = ?`,
        [transition.nextStatus, input.occurredAt, input.messageId]
      );
    }

    return {
      duplicate: false,
      eventId: input.eventId,
      messageId: input.messageId,
      statusApplied: transition.action === 'UPDATE' ? transition.nextStatus : message.status,
      action: transition.action,
      reason: transition.reason
    };
  });
}
