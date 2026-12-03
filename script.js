// ---------- 1. Grab elements ----------
const form = document.getElementById("event-form");
const titleInput = document.getElementById("event-title");
const categoryInput = document.getElementById("event-category");
const dateInput = document.getElementById("event-date");
const timeInput = document.getElementById("event-time");
const notesInput = document.getElementById("event-notes");
const eventList = document.getElementById("event-list");
const emptyState = document.getElementById("empty-state");

const searchInput = document.getElementById("search-input");
const filterSelect = document.getElementById("filter-category");
const statTotal = document.getElementById("stat-total");
const statUpcoming = document.getElementById("stat-upcoming");
const statDone = document.getElementById("stat-done");
const reminderInput = document.getElementById("event-reminder");
const notifyBtn = document.getElementById("notify-btn");
const notifyStatus = document.getElementById("notify-status");

const STORAGE_KEY = "eventPlannerEvents";

// ---------- 2. Load and save (localStorage) ----------
function loadEvents() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

let events = loadEvents();
let lastAddedId = null;

// ---------- 3. Helpers ----------
function sortedEvents() {
  return [...events].sort(function (a, b) {
    return (a.date + " " + a.time).localeCompare(b.date + " " + b.time);
  });
}

function formatDateTime(date, time) {
  const d = new Date(date + "T" + time);
  return d.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  });
}

// Does this event match the search box and the category filter?
function matchesFilters(ev) {
  const query = searchInput.value.trim().toLowerCase();
  const categoryOk = filterSelect.value === "all" || ev.category === filterSelect.value;
  const searchOk =
    ev.title.toLowerCase().includes(query) ||
    ev.notes.toLowerCase().includes(query);
  return categoryOk && searchOk;
}

// Work out the countdown text and its colour style
function getCountdown(ev) {
  if (ev.done) return { text: "Completed ✔", level: "done" };

  const now = new Date();
  const eventTime = new Date(ev.date + "T" + ev.time);
  const diffMs = eventTime - now;

  if (diffMs < 0) return { text: "Overdue", level: "overdue" };

  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 60) {
    return { text: "In " + Math.max(diffMinutes, 1) + " min", level: "soon" };
  }

  // Compare calendar days (midnight to midnight)
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventDay = new Date(eventTime.getFullYear(), eventTime.getMonth(), eventTime.getDate());
  const dayDiff = Math.round((eventDay - todayStart) / 86400000);

  if (dayDiff === 0) {
    return { text: "In " + Math.floor(diffMinutes / 60) + " hr", level: "soon" };
  }
  if (dayDiff === 1) return { text: "Tomorrow", level: "soon" };
  return { text: "In " + dayDiff + " days", level: "later" };
}

// Update the three stat boxes
function updateStats() {
  const now = new Date();
  statTotal.textContent = events.length;
  statDone.textContent = events.filter(function (e) { return e.done; }).length;
  statUpcoming.textContent = events.filter(function (e) {
    return !e.done && new Date(e.date + "T" + e.time) >= now;
  }).length;
}

// ---------- Reminders ----------
function updateNotifyUI() {
  if (!("Notification" in window)) {
    notifyStatus.textContent = "Your browser doesn't support notifications.";
    notifyBtn.hidden = true;
  } else if (Notification.permission === "granted") {
    notifyStatus.textContent = "🔔 Reminders are on (keep this tab open).";
    notifyBtn.hidden = true;
  } else if (Notification.permission === "denied") {
    notifyStatus.textContent = "🚫 Notifications are blocked. Allow them in your browser's site settings.";
    notifyBtn.hidden = true;
  } else {
    notifyStatus.textContent = "Turn on notifications to get event reminders.";
    notifyBtn.hidden = false;
  }
}

notifyBtn.addEventListener("click", function () {
  Notification.requestPermission().then(function (result) {
    updateNotifyUI();
    if (result === "granted") {
      new Notification("Reminders enabled ✅", {
        body: "You'll be notified when an event is coming up."
      });
    }
  });
});

function checkReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const now = new Date();
  let changed = false;

  events.forEach(function (ev) {
    // skip: done, already reminded, or no reminder chosen
    if (ev.done || ev.reminded || ev.reminder === undefined || ev.reminder === "") return;

    const eventTime = new Date(ev.date + "T" + ev.time);
    const remindAt = new Date(eventTime.getTime() - Number(ev.reminder) * 60000);
    const tooOld = new Date(eventTime.getTime() + 5 * 60000); // ignore reminders more than 5 min past the event

    if (now >= remindAt && now <= tooOld) {
      new Notification("⏰ " + ev.title, {
        body: ev.category.toUpperCase() + " • " + formatDateTime(ev.date, ev.time)
      });
      ev.reminded = true;
      changed = true;
    }
  });

  if (changed) saveEvents();
}-
function renderEvents() {
  eventList.innerHTML = "";
  const list = sortedEvents().filter(matchesFilters);

  // Pick the right "empty" message
  emptyState.hidden = list.length > 0;
  emptyState.textContent =
    events.length === 0
      ? "No events yet. Add your first one above! ✨"
      : "No events match your search. 🔎";

  list.forEach(function (ev) {
    const li = document.createElement("li");
    li.className = "event-card cat-" + ev.category;
    if (ev.done) li.classList.add("done");
    if (ev.id === lastAddedId) li.classList.add("enter");

    li.innerHTML =
      '<input type="checkbox" class="done-check" aria-label="Mark as done">' +
      '<div class="event-info">' +
        '<h3 class="event-title"></h3>' +
        '<p class="event-meta"></p>' +
        '<p class="event-notes"></p>' +
        '<span class="countdown"></span>' +
      "</div>" +
      '<button class="delete-btn" aria-label="Delete event">✕</button>';

    li.querySelector(".event-title").textContent = ev.title;
    li.querySelector(".event-meta").textContent =
      ev.category.toUpperCase() + " • " + formatDateTime(ev.date, ev.time) +
      (ev.reminder !== undefined && ev.reminder !== "" ? " 🔔" : "");
    li.querySelector(".event-notes").textContent = ev.notes;

    // Countdown badge
    const countdown = getCountdown(ev);
    const badge = li.querySelector(".countdown");
    badge.textContent = countdown.text;
    badge.classList.add(countdown.level);

    const checkbox = li.querySelector(".done-check");
    checkbox.checked = ev.done;
    checkbox.addEventListener("change", function () {
      ev.done = checkbox.checked;
      saveEvents();
      renderEvents();
    });

    li.querySelector(".delete-btn").addEventListener("click", function () {
      li.classList.add("removing");
      setTimeout(function () {
        events = events.filter(function (e) { return e.id !== ev.id; });
        saveEvents();
        renderEvents();
      }, 300);
    });

    eventList.appendChild(li);
  });

  updateStats();
  lastAddedId = null;
}

// ---------- 5. Add a new event ----------
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const newEvent = {
    id: Date.now(),
    title: titleInput.value.trim(),
    category: categoryInput.value,
    date: dateInput.value,
    time: timeInput.value,
    notes: notesInput.value.trim(),
    reminder: reminderInput.value,
    reminded: false,
    done: false
  };

  events.push(newEvent);
  lastAddedId = newEvent.id;
  saveEvents();
  renderEvents();
  form.reset();
  titleInput.focus();
});

// ---------- 6. Search and filter ----------
searchInput.addEventListener("input", renderEvents);
filterSelect.addEventListener("change", renderEvents);

// ---------- 7. Start up ----------
renderEvents();
updateNotifyUI();
checkReminders();
setInterval(renderEvents, 60000);   // refresh countdowns every minute
setInterval(checkReminders, 30000); // check for due reminders every 30 seconds
renderEvents();
setInterval(renderEvents, 60000); // refresh countdowns every minute