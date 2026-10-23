const API_BASE = "https://www.billablebit.com/api/extension";

const connectScreen = document.getElementById("connect-screen");
const mainScreen = document.getElementById("main-screen");
const tokenInput = document.getElementById("token-input");
const connectBtn = document.getElementById("connect-btn");
const oneClickConnectBtn = document.getElementById("one-click-connect-btn");
const manualToggleBtn = document.getElementById("manual-toggle-btn");
const manualConnect = document.getElementById("manual-connect");
const connectError = document.getElementById("connect-error");
const disconnectBtn = document.getElementById("disconnect-btn");
const idleView = document.getElementById("idle-view");
const runningView = document.getElementById("running-view");
const projectSelect = document.getElementById("project-select");
const taskWrap = document.getElementById("task-wrap");
const taskSelect = document.getElementById("task-select");
const noteInput = document.getElementById("note-input");
const billableCheckbox = document.getElementById("billable-checkbox");
const startBtn = document.getElementById("start-btn");
const stopBtn = document.getElementById("stop-btn");
const runningLabel = document.getElementById("running-label");
const elapsedEl = document.getElementById("elapsed");
const mainError = document.getElementById("main-error");

let token = null;
let projects = [];
let tickHandle = null;

function showScreen(name) {
  connectScreen.hidden = name !== "connect";
  mainScreen.hidden = name !== "main";
}

function formatElapsed(startedAtIso) {
  const ms = Date.now() - new Date(startedAtIso).getTime();
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function renderIdle() {
  idleView.hidden = false;
  runningView.hidden = true;
  if (tickHandle) {
    clearInterval(tickHandle);
    tickHandle = null;
  }

  projectSelect.innerHTML = '<option value="">No project</option>';
  for (const p of projects) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    projectSelect.appendChild(opt);
  }
  updateTaskOptions();
}

function updateTaskOptions() {
  const project = projects.find((p) => p.id === projectSelect.value);
  const tasks = project?.tasks ?? [];
  taskWrap.hidden = tasks.length === 0;
  taskSelect.innerHTML = '<option value="">No task</option>';
  for (const t of tasks) {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.name;
    taskSelect.appendChild(opt);
  }
}

function renderRunning(entry) {
  idleView.hidden = true;
  runningView.hidden = false;
  const parts = [entry.projectName || "No project"];
  if (entry.taskName) parts.push(entry.taskName);
  if (entry.note) parts.push(entry.note);
  runningLabel.textContent = parts.join(" · ");

  const tick = () => {
    elapsedEl.textContent = formatElapsed(entry.startedAt);
  };
  tick();
  tickHandle = setInterval(tick, 1000);
}

async function loadStatus() {
  mainError.textContent = "";
  try {
    const data = await apiFetch("/status");
    projects = data.projects;
    showScreen("main");
    if (data.runningEntry) {
      renderRunning(data.runningEntry);
    } else {
      renderIdle();
    }
  } catch (err) {
    if (String(err.message).includes("Unauthorized")) {
      await chrome.storage.local.remove("apiToken");
      token = null;
      showScreen("connect");
      connectError.textContent = "That token is no longer valid. Generate a new one.";
    } else {
      showScreen("main");
      mainError.textContent = err.message;
    }
  }
}

oneClickConnectBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: "https://www.billablebit.com/extension/connect" });
  window.close();
});

manualToggleBtn.addEventListener("click", () => {
  manualConnect.hidden = !manualConnect.hidden;
  manualToggleBtn.textContent = manualConnect.hidden ? "Paste a token instead" : "Hide";
});

connectBtn.addEventListener("click", async () => {
  const value = tokenInput.value.trim();
  if (!value) return;
  connectError.textContent = "";
  connectBtn.disabled = true;
  connectBtn.textContent = "Connecting...";
  token = value;
  try {
    await apiFetch("/status");
    await chrome.storage.local.set({ apiToken: value });
    tokenInput.value = "";
    await loadStatus();
  } catch (err) {
    token = null;
    connectError.textContent = err.message || "Could not connect with that token.";
  } finally {
    connectBtn.disabled = false;
    connectBtn.textContent = "Connect";
  }
});

disconnectBtn.addEventListener("click", async () => {
  await chrome.storage.local.remove("apiToken");
  token = null;
  showScreen("connect");
});

projectSelect.addEventListener("change", updateTaskOptions);

startBtn.addEventListener("click", async () => {
  mainError.textContent = "";
  startBtn.disabled = true;
  startBtn.textContent = "Starting...";
  try {
    await apiFetch("/clock-in", {
      method: "POST",
      body: JSON.stringify({
        projectId: projectSelect.value || null,
        taskId: taskSelect.value || null,
        note: noteInput.value.trim(),
        billable: billableCheckbox.checked,
      }),
    });
    noteInput.value = "";
    chrome.runtime.sendMessage({ type: "refreshBadge" });
    await loadStatus();
  } catch (err) {
    mainError.textContent = err.message;
  } finally {
    startBtn.disabled = false;
    startBtn.textContent = "Start timer";
  }
});

stopBtn.addEventListener("click", async () => {
  mainError.textContent = "";
  stopBtn.disabled = true;
  stopBtn.textContent = "Stopping...";
  try {
    await apiFetch("/clock-out", { method: "POST" });
    chrome.runtime.sendMessage({ type: "refreshBadge" });
    await loadStatus();
  } catch (err) {
    mainError.textContent = err.message;
  } finally {
    stopBtn.disabled = false;
    stopBtn.textContent = "Stop timer";
  }
});

(async function init() {
  const stored = await chrome.storage.local.get("apiToken");
  if (stored.apiToken) {
    token = stored.apiToken;
    showScreen("main");
    await loadStatus();
  } else {
    showScreen("connect");
  }
})();
