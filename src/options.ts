import { DEFAULT_STORAGE, type ExtensionStorage, getRemainingTime, formatTimeRemaining, getTodayDateString, isToday } from './types.js';

// DOM elements
const workModeToggle = document.getElementById('workModeToggle') as HTMLInputElement;
const timeLimitModeToggle = document.getElementById('timeLimitModeToggle') as HTMLInputElement;
const siteInput = document.getElementById('siteInput') as HTMLInputElement;
const addSiteBtn = document.getElementById('addSiteBtn');
const sitesList = document.getElementById('sitesList');
const errorMessage = document.getElementById('errorMessage');
const timeLimitTimerSection = document.getElementById('timeLimitTimerSection');
const timerValue = document.getElementById('timerValue');
const resetTimerBtn = document.getElementById('resetTimerBtn');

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
  if (!timeLimitTimerSection || !timerValue) return;
  
  const storage = await chrome.storage.sync.get(['timeLimitModeEnabled', 'timeLimitFirstAccess', 'timeLimitResetDate']) as ExtensionStorage;
  
  // Reset timer if needed
  await resetTimerIfNeeded();
  
  // Get updated storage
  const updatedStorage = await chrome.storage.sync.get(['timeLimitFirstAccess']) as ExtensionStorage;
  
  if (!storage.timeLimitModeEnabled) {
    timeLimitTimerSection.style.display = 'none';
    return;
  }
  
  timeLimitTimerSection.style.display = 'block';
  
  if (!updatedStorage.timeLimitFirstAccess) {
    timerValue.textContent = '30:00 (Not started)';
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
  
  if (timeLimitTimerSection) {
    timeLimitTimerSection.style.display = 'none';
  }
}

// Reset timer manually
async function resetTimer() {
  const today = getTodayDateString();
  await chrome.storage.sync.set({
    timeLimitFirstAccess: undefined,
    timeLimitResetDate: today
  });
  await updateTimerDisplay();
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
  
  // Render sites list
  renderSitesList(sites);
  
  // Update timer display
  if (timeLimitModeEnabled) {
    startTimerUpdates();
  } else {
    stopTimerUpdates();
  }
}

// Render sites list
function renderSitesList(sites: string[]) {
  if (!sitesList) return;
  
  sitesList.innerHTML = '';
  
  if (sites.length === 0) {
    sitesList.innerHTML = '<li class="empty-state">No sites blocked. Add a site to get started.</li>';
    return;
  }
  
  sites.forEach((site, index) => {
    const li = document.createElement('li');
    li.className = 'site-item';
    
    li.innerHTML = `
      <span class="site-domain">${escapeHtml(site)}</span>
      <button class="btn btn-small btn-danger" data-index="${index}">Remove</button>
    `;
    
    const removeBtn = li.querySelector('button');
    if (removeBtn) {
      removeBtn.addEventListener('click', async () => {
        await removeSite(index);
      });
    }
    
    sitesList.appendChild(li);
  });
}

// Escape HTML to prevent XSS
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Validate and normalize domain
function validateDomain(input: string): string | null {
  // Remove whitespace
  let domain = input.trim();
  
  // Remove protocol if present
  domain = domain.replace(/^https?:\/\//, '');
  
  // Remove path if present
  domain = domain.split('/')[0];
  
  // Remove port if present
  domain = domain.split(':')[0];
  
  // Remove www. prefix
  domain = domain.replace(/^www\./, '');
  
  // Basic validation - should contain at least one dot
  if (!domain.includes('.')) {
    return null;
  }
  
  // Try to validate as URL
  try {
    new URL(`https://${domain}`);
    return domain.toLowerCase();
  } catch {
    return null;
  }
}

// Show error message
function showError(message: string) {
  if (!errorMessage) return;
  errorMessage.textContent = message;
  errorMessage.style.display = 'block';
  setTimeout(() => {
    if (errorMessage) {
      errorMessage.style.display = 'none';
    }
  }, 3000);
}

// Add site
async function addSite() {
  if (!siteInput) return;
  
  const input = siteInput.value.trim();
  if (!input) {
    showError('Please enter a domain name');
    return;
  }
  
  const domain = validateDomain(input);
  if (!domain) {
    showError('Invalid domain format. Please enter a valid domain (e.g., instagram.com)');
    return;
  }
  
  const storage = await chrome.storage.sync.get(['blockedSites']) as ExtensionStorage;
  const sites = storage.blockedSites ?? DEFAULT_STORAGE.blockedSites;
  
  // Check if already exists
  if (sites.some(s => s.toLowerCase() === domain.toLowerCase())) {
    showError('This site is already in the blocked list');
    return;
  }
  
  // Add to list
  sites.push(domain);
  await chrome.storage.sync.set({ blockedSites: sites });
  
  // Clear input
  siteInput.value = '';
  
  // Reload state
  await loadState();
}

// Remove site
async function removeSite(index: number) {
  const storage = await chrome.storage.sync.get(['blockedSites']) as ExtensionStorage;
  const sites = storage.blockedSites ?? DEFAULT_STORAGE.blockedSites;
  
  sites.splice(index, 1);
  await chrome.storage.sync.set({ blockedSites: sites });
  
  await loadState();
}

// Toggle work mode
if (workModeToggle) {
  workModeToggle.addEventListener('change', async (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    await chrome.storage.sync.set({ workModeEnabled: enabled });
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

// Reset timer button
if (resetTimerBtn) {
  resetTimerBtn.addEventListener('click', async () => {
    await resetTimer();
  });
}

// Add site button
if (addSiteBtn) {
  addSiteBtn.addEventListener('click', addSite);
}

// Add site on Enter key
if (siteInput) {
  siteInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addSite();
    }
  });
}

// Initialize
loadState();

// Listen for storage changes
chrome.storage.onChanged.addListener(() => {
  loadState();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  stopTimerUpdates();
});
