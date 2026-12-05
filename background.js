importScripts("config.js");

// Process one tab at a time so simultaneous events can't create duplicate groups.
let queue = Promise.resolve();
const enqueue = (fn) =>
  (queue = queue.then(fn).catch((e) => console.warn("tab-grouping:", e)));

function siteFor(url) {
  if (!url) return null;
  try {
    return SITES[new URL(url).host] || null;
  } catch {
    return null;
  }
}

async function placeTab(tabId) {
  let tab;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch {
    return; // tab was closed
  }

  const site = siteFor(tab.url);
  if (!site || tab.pinned) return;

  const groups = await chrome.tabGroups.query({ windowId: tab.windowId });

  // Already in a correctly named group: nothing to do.
  const current = groups.find((g) => g.id === tab.groupId);
  if (current && current.title === site.label) return;

  // Reuse an existing group with this name in this window.
  const existing = groups.find((g) => g.title === site.label);
  if (existing) {
    await chrome.tabs.group({ tabIds: tab.id, groupId: existing.id });
    return;
  }

  // Otherwise create it. Color is set only at creation, so your manual changes stick.
  const groupId = await chrome.tabs.group({
    tabIds: tab.id,
    createProperties: { windowId: tab.windowId },
  });
  await chrome.tabGroups.update(groupId, { title: site.label, color: site.color });
}

// Fires on new tabs, link clicks, typed URLs, and navigation inside UI.
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) enqueue(() => placeTab(tabId));
});

// Group tabs that are already open (Edge startup, extension install/reload).
async function sweep() {
  const tabs = await chrome.tabs.query({});
  for (const t of tabs) await placeTab(t.id);
}
chrome.runtime.onInstalled.addListener(() => enqueue(sweep));
chrome.runtime.onStartup.addListener(() => enqueue(sweep));
