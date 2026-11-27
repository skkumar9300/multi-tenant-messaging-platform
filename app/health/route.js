import db from '@/app/lib/db';
import { handleApiError } from '@/app/lib/errors';

export async function GET() {
  try {
    await db.query('SELECT 1');
    return Response.json({ success: true, status: 'healthy', database: 'connected' });
  } catch (error) {
    return handleApiError(error);
  }
}
