export type SessionTimingState = 'LIVE' | 'UPCOMING' | 'ENDED';

/**
 * Returns current local HH:mm string in Asia/Kolkata (IST) so client/server
 * evaluations match clinic local wall-clock time regardless of device/cloud timezone.
 */
export function getCurrentIstTimeHHmm(now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const hour = parts.find(p => p.type === 'hour')?.value ?? '00';
    const minute = parts.find(p => p.type === 'minute')?.value ?? '00';
    return `${hour === '24' ? '00' : hour}:${minute}`;
  } catch {
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000 + 330 * 60_000;
    const ist = new Date(utcMs);
    return `${String(ist.getHours()).padStart(2, '0')}:${String(ist.getMinutes()).padStart(2, '0')}`;
  }
}

/**
 * Evaluates whether a session is LIVE, UPCOMING, or ENDED based on IST time and status.
 */
export function getSessionTimingState(
  startTime?: string | null,
  endTime?: string | null,
  status?: string | null,
  nowHHmm = getCurrentIstTimeHHmm(),
): SessionTimingState {
  if (status === 'CLOSED' || status === 'COMPLETED' || status === 'CANCELLED') {
    return 'ENDED';
  }
  if (status === 'OPD_STARTED' || status === 'IN_PROGRESS') {
    return 'LIVE';
  }
  if (!startTime || !endTime) {
    return 'UPCOMING';
  }
  const crossesMidnight = endTime <= startTime;
  if (crossesMidnight) {
    if (nowHHmm >= startTime || nowHHmm <= endTime) return 'LIVE';
    return 'UPCOMING';
  }
  if (nowHHmm > endTime) return 'ENDED';
  if (nowHHmm >= startTime && nowHHmm <= endTime) return 'LIVE';
  return 'UPCOMING';
}
