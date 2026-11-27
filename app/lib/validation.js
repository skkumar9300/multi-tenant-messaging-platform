import { z } from 'zod';

export const createMessageSchema = z.object({
  tenantId: z.string().trim().min(1, 'Tenant ID is required').max(100),
  conversationId: z.string().trim().min(1, 'Conversation ID is required').max(100),
  to: z.string().trim().min(3, 'Recipient is required').max(30),
  text: z.string().trim().min(1, 'Message text is required').max(5000)
});

export const providerWebhookSchema = z.object({
  eventId: z.string().trim().min(1).max(150),
  messageId: z.string().trim().min(1).max(100),
  status: z.enum(['SENT', 'DELIVERED', 'READ', 'FAILED']),
  occurredAt: z.string().datetime({ offset: true })
});
