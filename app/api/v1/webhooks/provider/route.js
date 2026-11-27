import db, { withTransaction } from '@/app/lib/db';
import { providerWebhookSchema } from '@/app/lib/validation';
import { ApiError, handleApiError } from '@/app/lib/errors';
import { evaluateStatusTransition } from '@/app/lib/status';
import { createId } from '@/app/lib/id';

// POST request to receive provider delivery-status webhook events
export async function POST(req) {
  let webhookData;
  try {
    const body = await req.json();
    webhookData = providerWebhookSchema.parse(body);
    const data = webhookData;

    const result = await withTransaction(async (connection) => {
      // Check idempotency before processing the event
      const [oldEvents] = await connection.query(
        'SELECT id, event_id AS eventId FROM provider_events WHERE event_id = ? LIMIT 1',
        [data.eventId]
      );

      if (oldEvents.length) {
        return { duplicate: true, eventId: data.eventId };
      }

      // Lock the message row so simultaneous events cannot overwrite each other
      const [messages] = await connection.query(
        'SELECT id, status FROM messages WHERE id = ? FOR UPDATE',
        [data.messageId]
      );

      if (!messages.length) {
        throw new ApiError(404, 'Message not found for webhook event');
      }

      const currentStatus = messages[0].status;
      const transition = evaluateStatusTransition(currentStatus, data.status);

      // Save the event before acknowledging the webhook
      await connection.query(
        `INSERT INTO provider_events
         (id, event_id, message_id, status, occurred_at, created_at)
         VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(6))`,
        [createId('pev'), data.eventId, data.messageId, data.status, new Date(data.occurredAt)]
      );

      if (transition.update) {
        const timestampColumn = {
          SENT: 'sent_at',
          DELIVERED: 'delivered_at',
          READ: 'read_at',
          FAILED: 'failed_at'
        }[data.status];

        await connection.query(
          `UPDATE messages SET status = ?, ${timestampColumn} = ? WHERE id = ?`,
          [data.status, new Date(data.occurredAt), data.messageId]
        );
      }

      return {
        duplicate: false,
        eventId: data.eventId,
        messageId: data.messageId,
        currentStatus: transition.update ? data.status : currentStatus,
        statusUpdated: transition.update,
        reason: transition.reason
      };
    });

    return Response.json({
      success: true,
      message: result.duplicate ? 'Duplicate event ignored' : 'Webhook processed successfully',
      data: result
    }, { status: 200 });
  } catch (error) {
    // A concurrent request may insert the same unique eventId after our first check.
    if (error?.code === 'ER_DUP_ENTRY') {
      try {
        const [rows] = await db.query(
          'SELECT event_id AS eventId FROM provider_events WHERE event_id = ? LIMIT 1',
          [webhookData?.eventId]
        );
        if (rows.length) {
          return Response.json({
            success: true,
            message: 'Duplicate event ignored',
            data: { duplicate: true, eventId: webhookData.eventId }
          });
        }
      } catch (lookupError) {
        console.error('Duplicate webhook lookup error:', {
          name: lookupError?.name,
          code: lookupError?.code
        });
      }
    }

    return handleApiError(error);
  }
}
