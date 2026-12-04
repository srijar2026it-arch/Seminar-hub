/* ===== SeminarHub script ===== */
"use strict";

const STORAGE_KEY = "seminarhub.registrations";
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

/* ---------- Dates (local time) ---------- */
// toISOString() is UTC and would give yesterday's date in India before 5:30 AM,
// so the YYYY-MM-DD string is built from local date parts instead.
function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* ---------- Seminar data, read from the cards in index.html ---------- */
const cards = $$(".card");
const seminars = cards.map((card) => ({ ...card.dataset, card }));
const findSeminar = (id) => seminars.find((s) => s.id === id);
const isOpen = (seminar) => seminar.date >= todayISO();

/* ---------- Storage ---------- */
function loadRegistrations() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return []; // storage blocked or corrupted
  }
}
let registrations = loadRegistrations();

function saveRegistrations() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(registrations));
    return true;
  } catch {
    return false;
  }
}

/* ---------- Mobile navigation ---------- */
const menuToggle = $("#menuToggle");
const navMenu = $("#navMenu");

function setMenu(open) {
  navMenu.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
}
menuToggle.addEventListener("click", () => setMenu(!navMenu.classList.contains("open")));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

/* ---------- Smooth scrolling for all in-page links ---------- */
function scrollToSection(element) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
}
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const target = $(link.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    scrollToSection(target);
  });
});

// Highlight the nav link of the section in view
const observer = new IntersectionObserver((entries) => {
  entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
    $$(".nav-menu ul a").forEach((a) => a.classList.toggle("active", a.hash === `#${entry.target.id}`));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
$$("main > section").forEach((section) => observer.observe(section));

/* ---------- Category filters ---------- */
$$(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const filter = chip.dataset.filter;
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    cards.forEach((card) => { card.hidden = filter !== "All" && card.dataset.category !== filter; });
    $("#filterStatus").textContent = `${cards.filter((c) => !c.hidden).length} seminars shown`;
  });
});

/* ---------- Registration form ---------- */
const form = $("#registrationForm");
const confirmation = $("#confirmation");
const seminarSelect = $("#seminar");
const dateInput = $("#regDate");
const fields = [...form.querySelectorAll("input, select")];

// Fill the dropdown; seminars that already happened are closed
seminars.forEach((s) => {
  const option = new Option(`${s.title} (${formatDate(s.date)})`, s.id);
  if (!isOpen(s)) {
    option.disabled = true;
    option.text += " - closed";
    const button = s.card.querySelector(".card-register");
    button.disabled = true;
    button.textContent = "Registration closed";
  }
  seminarSelect.add(option);
});

// Date limits: never before today, never after the chosen seminar
function updateDateLimits() {
  const seminar = findSeminar(seminarSelect.value);
  dateInput.min = todayISO();
  dateInput.max = seminar ? seminar.date : "";
}

function selectSeminar(id) {
  showForm();
  seminarSelect.value = id;
  updateDateLimits();
  validateField(seminarSelect);
  if (dateInput.value) validateField(dateInput);
  scrollToSection($("#register"));
  $("#fullName").focus({ preventScroll: true });
}
cards.forEach((card) => {
  card.querySelector(".card-register").addEventListener("click", () => selectSeminar(card.dataset.id));
});

/* ---------- Validation ---------- */
// Each rule returns an error message, or "" when the value is valid
const rules = {
  fullName: (v) => !v ? "Enter your full name." :
    /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,59}$/u.test(v) ? "" : "Use at least 2 characters: letters, spaces, dots, hyphens.",
  email: (v) => !v ? "Enter your college email address." :
    /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(v) ? "" : "Enter a valid email, like name@college.edu.",
  regNo: (v) => !v ? "Enter your register number." :
    /^[A-Za-z0-9/-]{4,20}$/.test(v) ? "" : "Use 4 to 20 letters, digits, / or -.",
  department: (v) => v ? "" : "Select your department.",
  year: (v) => v ? "" : "Select your year of study.",
  seminar: (v) => {
    const s = findSeminar(v);
    return !s ? "Select a seminar." : isOpen(s) ? "" : "Registration for this seminar has closed.";
  },
  regDate: (v) => {
    if (!v) return "Choose a registration date.";
    if (v < todayISO()) return "Past dates are not allowed. Choose today or later.";
    const s = findSeminar(seminarSelect.value);
    return s && v > s.date ? `Choose a date on or before the seminar (${formatDate(s.date)}).` : "";
  },
  // Indian mobile number: 10 digits starting 6-9, optional +91
  phone: (v) => !v ? "Enter your phone number." :
    /^(\+91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.",
};

function validateField(field) {
  // A half-typed date reports an empty value but sets badInput
  const message = field.validity.badInput ? "Enter a complete, valid date." : rules[field.id](field.value.trim());
  $(`#${field.id}-error`).textContent = message;
  field.setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}

fields.forEach((field) => {
  field.addEventListener("blur", () => validateField(field));
  const recheck = () => {
    $("#formError").textContent = "";
    if (field.getAttribute("aria-invalid") === "true") validateField(field);
  };
  field.addEventListener("input", recheck);
  field.addEventListener("change", recheck);
});
seminarSelect.addEventListener("change", () => {
  updateDateLimits();
  if (dateInput.value) validateField(dateInput);
});
dateInput.addEventListener("focus", updateDateLimits); // stays right past midnight
dateInput.addEventListener("change", () => validateField(dateInput));

/* ---------- Submission ---------- */
function generateId() {
  let id;
  do {
    const random = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(6, "0").slice(-6);
    id = `SH-${new Date().getFullYear()}-${random}`;
  } while (registrations.some((r) => r.id === id));
  return id;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  updateDateLimits();
  const invalid = fields.filter((field) => !validateField(field)); // validates every field
  if (invalid.length) {
    $("#formError").textContent = `Please fix ${invalid.length} highlighted field${invalid.length > 1 ? "s" : ""}.`;
    invalid[0].focus();
    return;
  }

  const value = (id) => $(`#${id}`).value.trim();
  const seminar = findSeminar(value("seminar"));
  const regNo = value("regNo").toUpperCase();

  if (registrations.some((r) => r.regNo === regNo && r.seminarId === seminar.id && r.status === "Confirmed")) {
    $("#formError").textContent = `Register number ${regNo} is already registered for ${seminar.title}.`;
    return;
  }

  const record = {
    id: generateId(),
    name: value("fullName"),
    email: value("email"),
    regNo,
    department: value("department"),
    year: value("year"),
    phone: value("phone"),
    seminarId: seminar.id,
    seminar: seminar.title,
    date: value("regDate"),
    status: "Confirmed",
  };
  registrations.unshift(record);
  const saved = saveRegistrations();
  renderRegistrations();

  $("#confName").textContent = record.name;
  $("#confSeminar").textContent = record.seminar;
  $("#confId").textContent = record.id;
  form.reset();
  clearErrors();
  form.hidden = true;
  confirmation.hidden = false;
  confirmation.focus({ preventScroll: true });
  scrollToSection($("#register"));
  showToast(`${record.name}, you're registered for ${record.seminar}.` +
    (saved ? "" : " Your browser blocked storage, so this will be lost on refresh."));
});

function clearErrors() {
  fields.forEach((field) => {
    field.removeAttribute("aria-invalid");
    $(`#${field.id}-error`).textContent = "";
  });
  $("#formError").textContent = "";
  updateDateLimits();
}
function showForm() {
  confirmation.hidden = true;
  form.hidden = false;
}
$("#registerAnother").addEventListener("click", () => {
  showForm();
  $("#fullName").focus();
});

/* ---------- Toast notification ---------- */
let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 5000);
}

/* ---------- My Registrations ---------- */
// textContent (never innerHTML) keeps user input from being run as code
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function renderRegistrations() {
  const list = $("#registrationList");
  list.replaceChildren();
  $("#emptyState").hidden = registrations.length > 0;

  registrations.forEach((r) => {
    const item = element("article", "", `reg${r.status === "Cancelled" ? " cancelled" : ""}`);
    const who = element("div");
    who.append(element("h3", r.seminar), element("small", `${r.name} · ${r.regNo}`));
    const ref = element("div");
    ref.append(element("small", "Registration ID"), element("strong", r.id));
    const when = element("div");
    when.append(element("small", `Registered for ${formatDate(r.date)}`), element("span", r.status, "status"));
    item.append(who, ref, when);

    if (r.status === "Confirmed") {
      const button = element("button", "Cancel", "btn btn-outline");
      button.type = "button";
      button.addEventListener("click", () => askToCancel(r));
      item.append(button);
    }
    list.append(item);
  });

  const active = registrations.filter((r) => r.status === "Confirmed");
  $("#statStudents").textContent = new Set(active.map((r) => r.regNo)).size;
}

/* ---------- Cancellation with a confirmation dialog ---------- */
const dialog = $("#cancelDialog");
let pendingId = null;

function askToCancel(record) {
  pendingId = record.id;
  $("#cancelText").textContent = `${record.name}'s seat for ${record.seminar} (${record.id}) will be released.`;
  dialog.showModal();
}
$("#keepButton").addEventListener("click", () => dialog.close());
$("#confirmCancel").addEventListener("click", () => {
  const record = registrations.find((r) => r.id === pendingId);
  if (record) {
    record.status = "Cancelled";
    saveRegistrations();
    renderRegistrations();
    showToast(`Registration ${record.id} cancelled.`);
  }
  dialog.close();
});

// Keep several open tabs in step
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) {
    registrations = loadRegistrations();
    renderRegistrations();
  }
});

/* ---------- Hero: statistics and next seminar ---------- */
$("#statSeminars").textContent = seminars.length;
$("#statSpeakers").textContent = new Set(seminars.map((s) => s.speaker)).size;
$("#copyYear").textContent = new Date().getFullYear();

const next = seminars.filter(isOpen).sort((a, b) => a.date.localeCompare(b.date))[0];
if (next) {
  const days = Math.round((new Date(`${next.date}T00:00:00`) - new Date(`${todayISO()}T00:00:00`)) / 86400000);
  $("#nextTitle").textContent = next.title;
  $("#nextInfo").textContent = `${formatDate(next.date)} · ${next.speaker}`;
  $("#nextCountdown").textContent = days === 0 ? "Happening today" : days === 1 ? "Tomorrow" : `In ${days} days`;
  $("#nextRegister").addEventListener("click", () => selectSeminar(next.id));
} else {
  $(".ticket").hidden = true;
}

updateDateLimits();
renderRegistrations();
