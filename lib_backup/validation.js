import { z } from 'zod';

export const createMessageSchema = z.object({
  tenantId: z.string().trim().min(1).max(100),
  conversationId: z.string().trim().min(1).max(100),
  to: z.string().trim().min(3).max(30),
  text: z.string().trim().min(1).max(5000)
});

export const providerWebhookSchema = z.object({
  eventId: z.string().trim().min(1).max(150),
  messageId: z.string().trim().min(1).max(100),
  status: z.enum(['SENT', 'DELIVERED', 'READ', 'FAILED']),
  occurredAt: z.string().datetime({ offset: true })
});

export function getTenantId(request) {
  const tenantId = request.headers.get('x-tenant-id')?.trim();
  if (!tenantId) {
    throw new Error('TENANT_HEADER_REQUIRED');
  }
  if (tenantId.length > 100) {
    throw new Error('INVALID_TENANT_HEADER');
  }
  return tenantId;
}
