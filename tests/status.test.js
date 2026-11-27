
import { describe, expect, it } from 'vitest';
import { evaluateStatusTransition } from '../app/lib/status';

describe('provider status transitions', () => {

    it('moves SENT to DELIVERED', () => {
        expect(evaluateStatusTransition('SENT', 'DELIVERED')).toEqual({
            update: true,
            reason: 'forward_transition'
        });
    });

    it('ignores an out-of-order event', () => {
        expect(evaluateStatusTransition('READ', 'SENT')).toEqual({
            update: false,
            reason: 'stale_out_of_order_event'
        });
    });

    it('keeps FAILED terminal', () => {
        expect(evaluateStatusTransition('FAILED', 'READ')).toEqual({
            update: false,
            reason: 'failed_is_terminal'
        });
    });

    it('allows failure from DELIVERED', () => {
        expect(evaluateStatusTransition('DELIVERED', 'FAILED')).toEqual({
            update: true,
            reason: 'failure_event'
        });
    });

    it('ignores repeated status', () => {
        expect(evaluateStatusTransition('SENT', 'SENT')).toEqual({
            update: false,
            reason: 'same_status'
        });
    });

    it('moves QUEUED to SENT', () => {
        expect(evaluateStatusTransition('QUEUED', 'SENT')).toEqual({
            update: true,
            reason: 'forward_transition'
        });
    });

});
