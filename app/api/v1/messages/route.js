import db from '@/app/lib/db';
import { createMessageSchema } from '@/app/lib/validation';
import { handleApiError } from '@/app/lib/errors';
import { createId } from '@/app/lib/id';

// POST request to create a new message
export async function POST(req) {

// return Response.json({
//       message: 'Message created successfully',
//     }, { status: 201 });

  try {
    const body = await req.json();
    const data = createMessageSchema.parse(body);

    const messageId = createId('msg');

    await db.query(
      `INSERT INTO messages
       (id, tenant_id, conversation_id, recipient, text, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'QUEUED', UTC_TIMESTAMP(6))`,
      [messageId, data.tenantId, data.conversationId, data.to, data.text]
    );

   
const [rows] = await db.query(
  "SELECT id, tenant_id AS tenantId, conversation_id AS conversationId, " +
  "recipient AS `to`, text, status, created_at AS createdAt " +
  "FROM messages WHERE id = ? AND tenant_id = ?",
  [messageId, data.tenantId]
);


    return Response.json({
      success: true,
      message: 'Message created successfully',
      data: rows[0]
    }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
