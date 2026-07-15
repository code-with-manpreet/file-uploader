// Format bytes like 1024 -> "1 KB"
export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

// Simple date string
export function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleString();
}
