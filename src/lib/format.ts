export function formatDate(timestamp: string | null | undefined): string {
  if (!timestamp) return 'Recently';
  return new Date(timestamp).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(timestamp: string | null | undefined): string {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitial(name: string | null | undefined): string {
  return (name?.trim().charAt(0) || '?').toUpperCase();
}
