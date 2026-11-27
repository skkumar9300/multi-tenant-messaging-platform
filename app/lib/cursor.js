import { ApiError } from './errors';

export function createCursor(createdAt, id) {
  return Buffer.from(JSON.stringify({ createdAt, id })).toString('base64url');
}

export function readCursor(cursor) {
  if (!cursor) return null;
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (!value.createdAt || !value.id) throw new Error('Invalid cursor');
    return value;
  } catch {
    throw new ApiError(400, 'Invalid pagination cursor');
  }
}
