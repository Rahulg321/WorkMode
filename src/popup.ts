import { DEFAULT_STORAGE, type ExtensionStorage, getRemainingTime, formatTimeRemaining, getTodayDateString, isToday } from './types.js';

// DOM elements
const workModeToggle = document.getElementById('workModeToggle') as HTMLInputElement;
const timeLimitModeToggle = document.getElementById('timeLimitModeToggle') as HTMLInputElement;
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const blockedCount = document.getElementById('blockedCount');
const optionsBtn = document.getElementById('optionsBtn');
const timeLimitTimer = document.getElementById('timeLimitTimer');
const timerValue = document.getElementById('timerValue');

let timerInterval: number | null = null;

// Reset timer if date changed
async function resetTimerIfNeeded(): Promise<void> {
  const storage = await chrome.storage.sync.get(['timeLimitResetDate', 'timeLimitFirstAccess']) as ExtensionStorage;
  const today = getTodayDateString();
  
  if (!storage.timeLimitResetDate || !isToday(storage.timeLimitResetDate)) {
    // Reset timer
    await chrome.storage.sync.set({
      timeLimitFirstAccess: undefined,
      timeLimitResetDate: today
    });
  }
}

// Update timer display
async function updateTimerDisplay() {
  if (!timeLimitTimer || !timerValue) return;
  
  const storage = await chrome.storage.sync.get(['timeLimitModeEnabled', 'timeLimitFirstAccess', 'timeLimitResetDate']) as ExtensionStorage;
  
  // Reset timer if needed
  await resetTimerIfNeeded();
  
  // Get updated storage
  const updatedStorage = await chrome.storage.sync.get(['timeLimitFirstAccess']) as ExtensionStorage;
  
  if (!storage.timeLimitModeEnabled) {
    timeLimitTimer.style.display = 'none';
    return;
  }
  
  timeLimitTimer.style.display = 'block';
  
  if (!updatedStorage.timeLimitFirstAccess) {
    timerValue.textContent = 'Not started';
    return;
  }
  
  const remaining = getRemainingTime(updatedStorage.timeLimitFirstAccess);
  timerValue.textContent = formatTimeRemaining(remaining);
}

// Start timer update interval
function startTimerUpdates() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
  }
  
  updateTimerDisplay();
  
  timerInterval = window.setInterval(() => {
    updateTimerDisplay();
  }, 1000); // Update every second
}

// Stop timer update interval
function stopTimerUpdates() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  
  if (timeLimitTimer) {
    timeLimitTimer.style.display = 'none';
  }
}

// Load current state
async function loadState() {
  const storage = await chrome.storage.sync.get(['workModeEnabled', 'timeLimitModeEnabled', 'blockedSites']) as ExtensionStorage;
  
  const workModeEnabled = storage.workModeEnabled ?? DEFAULT_STORAGE.workModeEnabled;
  const timeLimitModeEnabled = storage.timeLimitModeEnabled ?? DEFAULT_STORAGE.timeLimitModeEnabled;
  const sites = storage.blockedSites ?? DEFAULT_STORAGE.blockedSites;
  
  // Update toggles
  if (workModeToggle) {
    workModeToggle.checked = workModeEnabled;
  }
  
  if (timeLimitModeToggle) {
    timeLimitModeToggle.checked = timeLimitModeEnabled;
  }
  
  // Update status indicator (show if either mode is enabled)
  const anyModeEnabled = workModeEnabled || timeLimitModeEnabled;
  if (statusDot) {
    statusDot.className = anyModeEnabled ? 'status-dot active' : 'status-dot';
  }
  
  if (statusText) {
    statusText.textContent = anyModeEnabled ? 'On' : 'Off';
  }
  
  // Update blocked count
  if (blockedCount) {
    blockedCount.textContent = sites.length.toString();
  }
  
  // Update timer display
  if (timeLimitModeEnabled) {
    startTimerUpdates();
  } else {
    stopTimerUpdates();
  }
}

// Toggle work mode
if (workModeToggle) {
  workModeToggle.addEventListener('change', async (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    await chrome.storage.sync.set({ workModeEnabled: enabled });
    await loadState();
  });
}

// Toggle time limit mode
if (timeLimitModeToggle) {
  timeLimitModeToggle.addEventListener('change', async (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    await chrome.storage.sync.set({ timeLimitModeEnabled: enabled });
    await loadState();
  });
}

// Open options page
if (optionsBtn) {
  optionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
}

// Initialize
loadState();

// Listen for storage changes
chrome.storage.onChanged.addListener(() => {
  loadState();
});
