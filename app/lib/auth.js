import { ApiError } from './errors';

// Assignment assumption: x-tenant-id represents the authenticated tenant.
// In production, read this value from a verified session/JWT, not directly
// from an untrusted request header.
export async function verifyTenant(request) {
  const tenantId = request.headers.get('x-tenant-id')?.trim();
  if (!tenantId) throw new ApiError(400, 'x-tenant-id header is required');
  if (tenantId.length > 100) throw new ApiError(400, 'Invalid x-tenant-id header');
  return { tenantId };
}
