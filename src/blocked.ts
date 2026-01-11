// Get blocked URL from query params
const urlParams = new URLSearchParams(window.location.search);
const blockedUrl = urlParams.get('url');

if (blockedUrl) {
  const urlElement = document.getElementById('blockedUrl');
  if (urlElement) {
    try {
      const url = new URL(blockedUrl);
      urlElement.textContent = url.hostname;
    } catch {
      urlElement.textContent = blockedUrl;
    }
  }
}

// Go back button
const goBackBtn = document.getElementById('goBackBtn');
if (goBackBtn) {
  goBackBtn.addEventListener('click', () => {
    window.history.back();
  });
}

// Disable work mode button
const disableWorkModeBtn = document.getElementById('disableWorkModeBtn');
if (disableWorkModeBtn) {
  disableWorkModeBtn.addEventListener('click', async () => {
    await chrome.storage.sync.set({ workModeEnabled: false });
    if (blockedUrl) {
      window.location.href = blockedUrl;
    } else {
      window.history.back();
    }
  });
}
