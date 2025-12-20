/**
 * Format timestamp to "X minutes/hours/days ago" for mobile display
 */
export function formatTimeAgo(timestamp: number | null): string {
  if (!timestamp) return 'Nigdy';

  const now = Math.floor(Date.now() / 1000);
  const diff = now - timestamp;

  if (diff < 0) return 'Teraz';
  if (diff < 60) return 'Przed chwilą';
  if (diff < 3600) {
    const minutes = Math.floor(diff / 60);
    return `${minutes} min temu`;
  }
  if (diff < 86400) {
    const hours = Math.floor(diff / 3600);
    return `${hours}h temu`;
  }
  const days = Math.floor(diff / 86400);
  return `${days}d temu`;
}

/**
 * Format timestamp to readable date/time for mobile
 */
export function formatDateTime(timestamp: number | null): string {
  if (!timestamp) return 'Nigdy';

  const date = new Date(timestamp * 1000);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  }

  return date.toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format offline duration with full breakdown (days/hours)
 * Optimized for field technicians needing precise offline time
 */
export function formatOfflineDuration(timestamp: number | null): string {
  if (!timestamp) return 'Never online';

  const now = Math.floor(Date.now() / 1000);
  const diff = now - timestamp;

  if (diff < 0) return 'Just now';
  if (diff < 60) return 'Less than 1 min ago';

  if (diff < 3600) {
    const minutes = Math.floor(diff / 60);
    return `${minutes} min ago`;
  }

  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const minutes = Math.floor((diff % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ago`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m ago`;
  }
  return `${minutes}m ago`;
}
