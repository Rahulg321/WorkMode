// Content script for showing blocked page overlay
// This runs on all pages, but only shows the blocked message if we're on a blocked page

// Check if we're on a blocked extension page
if (window.location.protocol === 'chrome-extension:') {
  // The blocked.html page will handle its own UI
  // This script can be used for additional functionality if needed
}
