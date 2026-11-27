import db from '@/app/lib/db';
import { verifyTenant } from '@/app/lib/auth';
import { ApiError, handleApiError } from '@/app/lib/errors';

// GET request to retrieve one message for the authenticated tenant
export async function GET(req, { params }) {
  try {
    const tenant = await verifyTenant(req);
    const { messageId } = await params;

    
const [rows] = await db.query(
  "SELECT id, tenant_id AS tenantId, conversation_id AS conversationId, " +
  "recipient AS `to`, text, status, created_at AS createdAt, " +
  "sent_at AS sentAt, delivered_at AS deliveredAt, " +
  "read_at AS readAt, failed_at AS failedAt " +
  "FROM messages WHERE id = ? AND tenant_id = ? LIMIT 1",
  [messageId, tenant.tenantId]
);


    if (!rows.length) throw new ApiError(404, 'Message not found');

    return Response.json({ success: true, data: rows[0] });
  } catch (error) {
    return handleApiError(error);
  }
}
