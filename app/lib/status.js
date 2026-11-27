const STATUS_RANK = { QUEUED: 0, SENT: 1, DELIVERED: 2, READ: 3 };

export function evaluateStatusTransition(currentStatus, incomingStatus) {
  if (currentStatus === incomingStatus) {
    return { update: false, reason: 'same_status' };
  }

  if (currentStatus === 'FAILED') {
    return { update: false, reason: 'failed_is_terminal' };
  }

  if (incomingStatus === 'FAILED') {
    return { update: true, reason: 'failure_event' };
  }

  if (STATUS_RANK[incomingStatus] > STATUS_RANK[currentStatus]) {
    return { update: true, reason: 'forward_transition' };
  }

  return { update: false, reason: 'stale_out_of_order_event' };
}
