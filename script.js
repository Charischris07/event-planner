// ---------- 1. Grab elements ----------
const form = document.getElementById("event-form");
const titleInput = document.getElementById("event-title");
const categoryInput = document.getElementById("event-category");
const dateInput = document.getElementById("event-date");
const timeInput = document.getElementById("event-time");
const notesInput = document.getElementById("event-notes");
const eventList = document.getElementById("event-list");
const emptyState = document.getElementById("empty-state");

const STORAGE_KEY = "eventPlannerEvents";

// ---------- 2. Load and save (localStorage) ----------
function loadEvents() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return []; // if saved data is broken, start fresh
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

let events = loadEvents();
let lastAddedId = null; // so only the NEW card plays the entrance animation

// ---------- 3. Helpers ----------
function sortedEvents() {
  // sort by "date time" text, earliest first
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

// ---------- 4. Draw everything on screen ----------
function renderEvents() {
  eventList.innerHTML = "";
  const list = sortedEvents();
  emptyState.hidden = list.length > 0;

  list.forEach(function (ev) {
    const li = document.createElement("li");
    li.className = "event-card cat-" + ev.category;
    if (ev.done) li.classList.add("done");
    if (ev.id === lastAddedId) li.classList.add("enter");

    // Fixed HTML structure only (no user text inside it)
    li.innerHTML =
      '<input type="checkbox" class="done-check" aria-label="Mark as done">' +
      '<div class="event-info">' +
        '<h3 class="event-title"></h3>' +
        '<p class="event-meta"></p>' +
        '<p class="event-notes"></p>' +
      "</div>" +
      '<button class="delete-btn" aria-label="Delete event">✕</button>';

    // User text goes in with textContent, which is safe
    li.querySelector(".event-title").textContent = ev.title;
    li.querySelector(".event-meta").textContent =
      ev.category.toUpperCase() + " • " + formatDateTime(ev.date, ev.time);
    li.querySelector(".event-notes").textContent = ev.notes;

    // Done checkbox
    const checkbox = li.querySelector(".done-check");
    checkbox.checked = ev.done;
    checkbox.addEventListener("change", function () {
      ev.done = checkbox.checked;
      saveEvents();
      renderEvents();
    });

    // Delete button: play the exit animation, then remove
    li.querySelector(".delete-btn").addEventListener("click", function () {
      li.classList.add("removing");
      setTimeout(function () {
        events = events.filter(function (e) { return e.id !== ev.id; });
        saveEvents();
        renderEvents();
      }, 300); // matches the 0.3s CSS animation
    });

    eventList.appendChild(li);
  });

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
    done: false
  };

  events.push(newEvent);
  lastAddedId = newEvent.id;
  saveEvents();
  renderEvents();
  form.reset();
  titleInput.focus(); // cursor goes back to the title, ready for the next one
});

// ---------- 6. Show saved events when the page opens ----------
renderEvents();