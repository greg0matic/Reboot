
// Simple in-memory logging system
let logs: string[] = [];

export function logMessage(message: string) {
  logs.push(`${new Date().toISOString()}: ${message}`);
}

export function exportLogsAsText(): string {
  return logs.join('\n');
}

export function clearLogs() {
  logs = [];
}
