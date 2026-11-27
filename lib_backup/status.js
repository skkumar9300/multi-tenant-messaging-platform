export const STATUS_RANK = {
  QUEUED: 0,
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
  FAILED: 4
};

/**
 * Transition rules used by the assignment.
 * QUEUED -> SENT/FAILED
 * SENT -> DELIVERED/FAILED
 * DELIVERED -> READ
 * READ -> READ (idempotent/repeated event)
 * FAILED -> FAILED (terminal)
 * An event with a lower rank than the current status is ignored as stale.
 * FAILED is treated as terminal once accepted.
 */
export function evaluateStatusTransition(currentStatus, incomingStatus) {
  if (currentStatus === incomingStatus) {
    return { action: 'NOOP', nextStatus: currentStatus, reason: 'same_status' };
  }

  if (currentStatus === 'FAILED') {
    return { action: 'NOOP', nextStatus: currentStatus, reason: 'failed_is_terminal' };
  }

  if (incomingStatus === 'FAILED') {
    return { action: 'UPDATE', nextStatus: 'FAILED', reason: 'failure_event' };
  }

  if (STATUS_RANK[incomingStatus] > STATUS_RANK[currentStatus]) {
    return { action: 'UPDATE', nextStatus: incomingStatus, reason: 'forward_transition' };
  }

  return { action: 'NOOP', nextStatus: currentStatus, reason: 'stale_out_of_order_event' };
}
