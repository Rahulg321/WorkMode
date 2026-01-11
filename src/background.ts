import { DEFAULT_STORAGE, type ExtensionStorage, getTodayDateString, isToday, getRemainingTime, TIME_LIMIT_MS } from './types.js';

// Initialize storage with default values if not set
chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.sync.get(['workModeEnabled', 'timeLimitModeEnabled', 'blockedSites']);
  
  if (result.workModeEnabled === undefined) {
    await chrome.storage.sync.set({ workModeEnabled: DEFAULT_STORAGE.workModeEnabled });
  }
  
  if (result.timeLimitModeEnabled === undefined) {
    await chrome.storage.sync.set({ timeLimitModeEnabled: DEFAULT_STORAGE.timeLimitModeEnabled });
  }
  
  if (!result.blockedSites || result.blockedSites.length === 0) {
    await chrome.storage.sync.set({ blockedSites: DEFAULT_STORAGE.blockedSites });
  }
});

// Extract domain from URL
function extractDomain(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    // Remove 'www.' prefix if present
    return hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

// Check if URL matches any blocked site
function isBlocked(url: string, blockedSites: string[]): boolean {
  const domain = extractDomain(url);
  if (!domain) return false;
  
  return blockedSites.some(blockedSite => {
    const blocked = blockedSite.toLowerCase().replace(/^www\./, '');
    
    // Exact match or subdomain match
    return domain === blocked || domain.endsWith('.' + blocked);
  });
}

// Reset timer if date has changed
async function resetTimerIfNeeded(): Promise<void> {
  const storage = await chrome.storage.sync.get(['timeLimitResetDate']) as ExtensionStorage;
  const today = getTodayDateString();
  
  if (!storage.timeLimitResetDate || !isToday(storage.timeLimitResetDate)) {
    // Reset timer - clear first access timestamp
    await chrome.storage.sync.set({
      timeLimitFirstAccess: undefined,
      timeLimitResetDate: today
    });
  }
}

// Check if Time Limit Mode should block this URL
async function shouldBlockInTimeLimitMode(url: string, blockedSites: string[]): Promise<boolean> {
  // Reset timer if needed (daily reset) - do this first
  await resetTimerIfNeeded();
  
  // Get storage after potential reset
  const storage = await chrome.storage.sync.get(['timeLimitModeEnabled', 'timeLimitFirstAccess']) as ExtensionStorage;
  
  if (!storage.timeLimitModeEnabled) {
    return false; // Time Limit Mode not enabled, don't block
  }
  
  if (!isBlocked(url, blockedSites)) {
    return false; // Not a blocked site, don't block
  }
  
  if (!storage.timeLimitFirstAccess) {
    // First access - allow and record timestamp
    await chrome.storage.sync.set({ timeLimitFirstAccess: Date.now() });
    return false; // Allow first access
  }
  
  // Check if 30 minutes have elapsed
  const remainingTime = getRemainingTime(storage.timeLimitFirstAccess);
  
  if (remainingTime <= 0) {
    return true; // Time expired, block
  }
  
  return false; // Within 30-minute window, allow
}

// Block navigation to blocked sites
chrome.webNavigation.onBeforeNavigate.addListener(
  async (details) => {
    // Only process main frame navigations
    if (details.frameId !== 0) return;
    
    const storage = await chrome.storage.sync.get(['workModeEnabled', 'timeLimitModeEnabled', 'blockedSites']) as ExtensionStorage;
    const blockedSites = storage.blockedSites || DEFAULT_STORAGE.blockedSites;
    
    if (!isBlocked(details.url, blockedSites)) {
      return; // Not a blocked site, allow
    }
    
    // Work Mode takes precedence - if enabled, block immediately
    if (storage.workModeEnabled) {
      chrome.tabs.update(details.tabId, {
        url: chrome.runtime.getURL(`blocked.html?url=${encodeURIComponent(details.url)}`)
      });
      return;
    }
    
    // Check Time Limit Mode
    const shouldBlock = await shouldBlockInTimeLimitMode(details.url, blockedSites);
    
    if (shouldBlock) {
      // Cancel the navigation and redirect to blocked page
      chrome.tabs.update(details.tabId, {
        url: chrome.runtime.getURL(`blocked.html?url=${encodeURIComponent(details.url)}`)
      });
    }
  },
  { url: [{ schemes: ['http', 'https'] }] }
);
