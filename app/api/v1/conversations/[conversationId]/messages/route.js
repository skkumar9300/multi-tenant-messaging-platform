
import db from '@/app/lib/db';
import { verifyTenant } from '@/app/lib/auth';
import { ApiError, handleApiError } from '@/app/lib/errors';
import { createCursor, readCursor } from '@/app/lib/cursor';

export async function GET(req, { params }) {
    try {
        const tenant = await verifyTenant(req);
        const { conversationId } = await params;

        const url = new URL(req.url);
        const limit = Number(url.searchParams.get('limit') || 20);

        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            throw new ApiError(400, 'limit must be between 1 and 100');
        }

        const cursor = readCursor(url.searchParams.get('cursor'));

        let cursorSql = '';
        const queryParams = [tenant.tenantId, conversationId];

        if (cursor) {
            cursorSql = ' AND (created_at > ? OR (created_at = ? AND id > ?))';

            queryParams.push(
                cursor.createdAt,
                cursor.createdAt,
                cursor.id
            );
        }

        queryParams.push(limit + 1);

        const [rows] = await db.query(
            "SELECT id, tenant_id AS tenantId, conversation_id AS conversationId, " +
            "recipient AS `to`, text, status, created_at AS createdAt, " +
            "sent_at AS sentAt, delivered_at AS deliveredAt, " +
            "read_at AS readAt, failed_at AS failedAt " +
            "FROM messages " +
            "WHERE tenant_id = ? AND conversation_id = ? " +
            cursorSql +
            " ORDER BY created_at ASC, id ASC LIMIT ?",
            queryParams
        );

        const hasMore = rows.length > limit;
        const messages = rows.slice(0, limit);

        const lastMessage = messages[messages.length - 1];

        const nextCursor = hasMore && lastMessage
            ? createCursor(lastMessage.createdAt, lastMessage.id)
            : null;

        return Response.json({
            success: true,
            data: {
                items: messages,
                nextCursor,
                hasMore
            }
        });

    } catch (error) {
        return handleApiError(error);
    }
}
