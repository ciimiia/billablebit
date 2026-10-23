const API_BASE = "https://www.billablebit.com/api/extension";

async function getToken() {
  const { apiToken } = await chrome.storage.local.get("apiToken");
  return apiToken || null;
}

async function refreshBadge() {
  const token = await getToken();
  if (!token) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/status`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      chrome.action.setBadgeText({ text: "" });
      return;
    }
    const data = await res.json();
    if (data.runningEntry) {
      const startedMs = new Date(data.runningEntry.startedAt).getTime();
      const mins = Math.max(0, Math.floor((Date.now() - startedMs) / 60000));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      chrome.action.setBadgeText({ text: h > 0 ? `${h}h${m}` : `${m}m` });
      chrome.action.setBadgeBackgroundColor({ color: "#16305c" });
    } else {
      chrome.action.setBadgeText({ text: "" });
    }
  } catch {
    // offline or network error; leave the existing badge as-is
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("refresh", { periodInMinutes: 1 });
  refreshBadge();
});

chrome.runtime.onStartup.addListener(() => {
  refreshBadge();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "refresh") refreshBadge();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && "apiToken" in changes) refreshBadge();
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "refreshBadge") refreshBadge();

  if (msg && msg.type === "tokenReceived" && msg.token) {
    chrome.storage.local.set({ apiToken: msg.token }).then(() => {
      refreshBadge();
      if (sender.tab && sender.tab.id) {
        setTimeout(() => chrome.tabs.remove(sender.tab.id).catch(() => {}), 1200);
      }
    });
  }
});
