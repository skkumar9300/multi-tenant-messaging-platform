import { ApiError } from './errors';

export function encodeCursor(createdAt, id) {
  return Buffer.from(JSON.stringify({ createdAt, id }), 'utf8').toString('base64url');
}

export function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!parsed?.createdAt || !parsed?.id) throw new Error('invalid');
    return parsed;
  } catch {
    throw new ApiError(400, 'Invalid cursor', undefined);
  }
}
