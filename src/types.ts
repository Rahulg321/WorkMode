export interface ExtensionStorage {
  workModeEnabled: boolean;
  timeLimitModeEnabled: boolean;
  blockedSites: string[];
  timeLimitFirstAccess?: number; // Timestamp (ms) of first access in Time Limit Mode
  timeLimitResetDate?: string; // Date string (YYYY-MM-DD) of last reset
}

export const DEFAULT_BLOCKED_SITES = [
  "instagram.com",
  "twitter.com",
  "x.com",
  "facebook.com",
];

export const DEFAULT_STORAGE: ExtensionStorage = {
  workModeEnabled: false,
  timeLimitModeEnabled: false,
  blockedSites: DEFAULT_BLOCKED_SITES,
};

// Time Limit Mode constants
export const TIME_LIMIT_MINUTES = 30;
export const TIME_LIMIT_MS = TIME_LIMIT_MINUTES * 60 * 1000;

// Utility functions for timer logic

/**
 * Get current date as YYYY-MM-DD string
 */
export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Check if date string is today
 */
export function isToday(dateString: string): boolean {
  return dateString === getTodayDateString();
}

/**
 * Calculate remaining time in milliseconds
 * Returns negative number if time has elapsed
 */
export function getRemainingTime(firstAccess: number): number {
  const now = Date.now();
  const elapsed = now - firstAccess;
  return TIME_LIMIT_MS - elapsed;
}

/**
 * Format remaining time as MM:SS or "Expired"
 */
export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) {
    return 'Expired';
  }
  
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
