const STORAGE_KEY = "retzef-habits-v1";
const READING_STORAGE_KEY = "retzef-reading-v1";
const WAKE_STORAGE_KEY = "retzef-wake-v1";
const WAKE_DAYS = [0, 1, 2, 3, 4];
const CLOUD_TOKEN_KEY = "retzef-github-token-v1";
const CLOUD_GIST_KEY = "retzef-github-gist-id-v1";
const CLOUD_FILE_NAME = "retzef-habit-data.json";
const LOCAL_UPDATED_KEY = "retzef-local-updated-at-v1";
const LOCAL_BACKUPS_KEY = "retzef-local-backups-v1";
const RECORD_STAMPS_KEY = "recordStamps";
const DELETED_HABITS_KEY = "retzef-deleted-habits-v1";
const RECOVERY_ARTIFACT = "recovery-v1.json";
const SCREEN_TIME_ENDPOINT = "https://script.google.com/macros/s/AKfycbyLZh6huB1jR-sB52F5gf-vuo8ozelARbpC2wQPo2jLj-aicdiAb2z7zKC5vz7b2Rp9Qw/exec";
const SCREEN_TIME_HABIT_ID = "screen-time-under-3-hours-v1";
const SCREEN_TIME_AUTOMATION_TYPE = "screen-time-under-hours";
const SCREEN_TIME_HABIT_NAME = "שימוש בטלפון - פחות מ־3 שעות";
const GOAL_DAYS = [7, 30, 60, 100];
const DAILY_READING_GOAL = 5;
const dayLabels = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const colorOptions = ["#2f8f6f", "#4878c7", "#d86445", "#d7a528", "#7b62b3", "#2b8a9d", "#9a6a3a"];

const els = {
  todayLabel: document.querySelector("#todayLabel"),
  todayTitle: document.querySelector("#todayTitle"),
  todaySummary: document.querySelector("#todaySummary"),
  todayRing: document.querySelector("#todayRing"),
  todayPercent: document.querySelector("#todayPercent"),
  scoreValue: document.querySelector("#scoreValue"),
  scoreDone: document.querySelector("#scoreDone"),
  scoreMissed: document.querySelector("#scoreMissed"),
  prevDay: document.querySelector("#prevDay"),
  goToday: document.querySelector("#goToday"),
  nextDay: document.querySelector("#nextDay"),
  selectedMonth: document.querySelector("#selectedMonth"),
  weekStrip: document.querySelector("#weekStrip"),
  todayHabits: document.querySelector("#todayHabits"),
  allHabits: document.querySelector("#allHabits"),
  archivedHabits: document.querySelector("#archivedHabits"),
  archiveSection: document.querySelector("#archiveSection"),
  archiveCount: document.querySelector("#archiveCount"),
  archiveHabit: document.querySelector("#archiveHabit"),
  habitDayEditor: document.querySelector("#habitDayEditor"),
  habitDayLabel: document.querySelector("#habitDayLabel"),
  habitDayStatus: document.querySelector("#habitDayStatus"),
  statsGrid: document.querySelector("#statsGrid"),
  googleAccount: document.querySelector("#googleAccount"),
  googleAvatar: document.querySelector("#googleAvatar"),
  googleName: document.querySelector("#googleName"),
  googleEmail: document.querySelector("#googleEmail"),
  connectGoogle: document.querySelector("#connectGoogle"),
  syncGoogle: document.querySelector("#syncGoogle"),
  restoreBackup: document.querySelector("#restoreBackup"),
  disconnectGoogle: document.querySelector("#disconnectGoogle"),
  googleCloudStatus: document.querySelector("#googleCloudStatus"),
  githubToken: document.querySelector("#githubToken"),
  saveGithubToken: document.querySelector("#saveGithubToken"),
  uploadCloud: document.querySelector("#uploadCloud"),
  downloadCloud: document.querySelector("#downloadCloud"),
  cloudStatus: document.querySelector("#cloudStatus"),
  monthGrid: document.querySelector("#monthGrid"),
  monthTitle: document.querySelector("#monthTitle"),
  dialog: document.querySelector("#habitDialog"),
  form: document.querySelector("#habitForm"),
  dialogMode: document.querySelector("#dialogMode"),
  habitId: document.querySelector("#habitId"),
  habitName: document.querySelector("#habitName"),
  habitTime: document.querySelector("#habitTime"),
  habitNote: document.querySelector("#habitNote"),
  habitTrackingModes: document.querySelectorAll('input[name="trackingMode"]'),
  habitTypes: document.querySelectorAll('input[name="habitType"]'),
  habitCountsTowardScore: document.querySelector("#habitCountsTowardScore"),
  dayPicker: document.querySelector("#dayPicker"),
  colorPicker: document.querySelector("#colorPicker"),
  deleteHabit: document.querySelector("#deleteHabit"),
  statsDialog: document.querySelector("#statsDialog"),
  closeStatsDialog: document.querySelector("#closeStatsDialog"),
  statsHabitName: document.querySelector("#statsHabitName"),
  habitStatsGrid: document.querySelector("#habitStatsGrid"),
  goalList: document.querySelector("#goalList"),
  statsPrevMonth: document.querySelector("#statsPrevMonth"),
  statsNextMonth: document.querySelector("#statsNextMonth"),
  habitCalendarTitle: document.querySelector("#habitCalendarTitle"),
  habitCalendarWeekdays: document.querySelector("#habitCalendarWeekdays"),
  habitCalendarGrid: document.querySelector("#habitCalendarGrid"),
  openAddBook: document.querySelector("#openAddBook"),
  readingScore: document.querySelector("#readingScore"),
  readingTotalPages: document.querySelector("#readingTotalPages"),
  readingElapsedDays: document.querySelector("#readingElapsedDays"),
  dailyReadingSummary: document.querySelector("#dailyReadingSummary"),
  dailyReadingValue: document.querySelector("#dailyReadingValue"),
  dailyReadingBar: document.querySelector("#dailyReadingBar"),
  bookList: document.querySelector("#bookList"),
  bookDialog: document.querySelector("#bookDialog"),
  bookForm: document.querySelector("#bookForm"),
  bookDialogMode: document.querySelector("#bookDialogMode"),
  closeBookDialog: document.querySelector("#closeBookDialog"),
  bookId: document.querySelector("#bookId"),
  bookTitle: document.querySelector("#bookTitle"),
  bookAuthor: document.querySelector("#bookAuthor"),
  bookTotalPages: document.querySelector("#bookTotalPages"),
  bookInitialPageLabel: document.querySelector("#bookInitialPageLabel"),
  bookInitialPage: document.querySelector("#bookInitialPage"),
  deleteBook: document.querySelector("#deleteBook"),
  pageDialog: document.querySelector("#pageDialog"),
  pageForm: document.querySelector("#pageForm"),
  closePageDialog: document.querySelector("#closePageDialog"),
  pageBookTitle: document.querySelector("#pageBookTitle"),
  pageBookId: document.querySelector("#pageBookId"),
  bookCurrentPage: document.querySelector("#bookCurrentPage"),
};

let habits = loadHabits();
let deletedHabits = loadDeletedHabits();
let readingData = loadReadingData();
let wakeData = loadWakeData();
let wakeEditingKey = null;
let selectedDate = startOfDay(new Date());
let selectedDays = [0, 1, 2, 3, 4, 5, 6];
let selectedColor = colorOptions[0];
let cloudTimer = null;
let cloudBusy = false;
let googleTimer = null;
let googlePending = false;

function syncHint(text) {
  document.getElementById("syncHint").textContent = text;
}

function flushGoogle() {
  if (!googlePending || googleBusy || !googleUser || !googleCloudHydrated) return;
  window.clearTimeout(googleTimer);
  googleTimer = null;
  uploadGoogleData({ manual: false });
}
let dateStripScrollTimer = null;
let dateStripProgrammaticScrollUntil = 0;
let googleBusy = false;
let googleUser = null;
let googleCloudReady = false;
let googleCloudHydrated = false;
let dayRefreshTimer = null;
let statsHabitId = null;
let statsSelectedDate = null;
let statsCalendarMonth = startOfMonth(new Date());
let screenTimeSyncPromise = null;

function start() {
  buildPickers();
  bindEvents();
  render();
  restoreFromRecoveryLink().finally(() => syncScreenTimeBonus());
  initializeGoogleCloud();
  scheduleNextDayRefresh();
  registerServiceWorker();
}

function loadHabits() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const normalized = normalizeHabits(parsed);
        if (JSON.stringify(normalized) !== JSON.stringify(parsed)) {
          localStorage.setItem(LOCAL_UPDATED_KEY, new Date().toISOString());
        }
        return normalized;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  return [
    {
      id: crypto.randomUUID(),
      name: "שתיית מים",
      time: "בוקר",
      note: "כוס אחת לפני הקפה",
      days: [0, 1, 2, 3, 4, 5, 6],
      color: "#2f8f6f",
      trackingMode: "streak",
      countsTowardScore: true,
      records: {},
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      name: "הליכה קצרה",
      time: "ערב",
      note: "גם 10 דקות נחשבות",
      days: [0, 1, 2, 3, 4],
      color: "#4878c7",
      trackingMode: "streak",
      countsTowardScore: true,
      records: {},
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      name: "קריאה",
      time: "גמיש",
      note: "עמוד אחד לפחות",
      days: [0, 1, 2, 3, 4, 5, 6],
      color: "#d86445",
      trackingMode: "streak",
      countsTowardScore: true,
      records: {},
      createdAt: new Date().toISOString(),
    },
  ];
}

function normalizeHabits(items) {
  return items.map(normalizeHabit);
}

function normalizeHabit(habit) {
  const percentageDefault = isPercentageMigrationHabit(habit?.name);
  const forcePercentage = isForcedPercentageHabit(habit?.name);
  const isBonus = habit?.isBonus === true;
  const normalizedDays = Array.isArray(habit?.days)
    ? [...new Set(habit.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b)
    : [];
  const trackingMode = forcePercentage
    ? "percentage"
    : habit?.trackingMode === "percentage" || habit?.trackingMode === "streak"
      ? habit.trackingMode
      : percentageDefault ? "percentage" : "streak";
  const countsTowardScore = isBonus
    ? true
    : forcePercentage
    ? false
    : typeof habit?.countsTowardScore === "boolean"
      ? habit.countsTowardScore
      : !percentageDefault;

  return {
    ...habit,
    id: habit?.id || crypto.randomUUID(),
    name: String(habit?.name || "הרגל ללא שם"),
    time: String(habit?.time || "גמיש"),
    note: String(habit?.note || ""),
    days: normalizedDays.length ? normalizedDays : [0, 1, 2, 3, 4, 5, 6],
    color: habit?.color || colorOptions[0],
    trackingMode,
    isBonus,
    countsTowardScore,
    records: habit?.records && typeof habit.records === "object" ? habit.records : {},
    createdAt: habit?.createdAt || new Date().toISOString(),
  };
}

function isPercentageMigrationHabit(name) {
  const words = String(name || "")
    .trim()
    .split(/[^\u0590-\u05ff]+/)
    .filter(Boolean);
  return words.includes("טלפון") || words.includes("חצי");
}

function isForcedPercentageHabit(name) {
  const compactName = String(name || "").trim().replaceAll(" ", "");
  return compactName === "ק.ר";
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

// Every change to a day gets a stamp, so a merge can tell which side changed
// that day last. Without it an older copy could restore a day the user cleared.
function stampHabitRecord(habit, key, when = new Date().toISOString()) {
  if (!habit || !key) return;
  if (!habit[RECORD_STAMPS_KEY] || typeof habit[RECORD_STAMPS_KEY] !== "object") habit[RECORD_STAMPS_KEY] = {};
  habit[RECORD_STAMPS_KEY][key] = when;
}

function mergeCloudPayloads(current, incoming) {
  const merge = window.retzefMerge;
  return merge?.mergePayloads ? merge.mergePayloads(current, incoming) : (incoming ?? current);
}

function mergeDeletedHabits(left, right) {
  const merge = window.retzefMerge;
  if (merge?.mergeDeleted) return merge.mergeDeleted(left, right);
  return { ...(left || {}), ...(right || {}) };
}

function cloudPayloadsMatch(left, right) {
  const merge = window.retzefMerge;
  return merge?.payloadsMatch ? merge.payloadsMatch(left, right) : false;
}

function loadDeletedHabits() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DELETED_HABITS_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveDeletedHabits() {
  localStorage.setItem(DELETED_HABITS_KEY, JSON.stringify(deletedHabits));
}

function loadReadingData() {
  const saved = localStorage.getItem(READING_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed?.books)) {
        return {
          startedAt: parsed.startedAt ?? null,
          books: parsed.books.map(normalizeBook),
        };
      }
    } catch {
      localStorage.removeItem(READING_STORAGE_KEY);
    }
  }
  return { startedAt: null, books: [] };
}

function normalizeBook(book) {
  const startPage = Math.max(0, Math.round(Number(book.startPage) || 0));
  const savedCurrentPage = Number(book.currentPage);
  const currentPage = Math.max(0, Math.round(Number.isFinite(savedCurrentPage) ? savedCurrentPage : startPage));
  const totalPages = Number(book.totalPages) > 0 ? Math.round(Number(book.totalPages)) : null;
  return {
    id: book.id || crypto.randomUUID(),
    title: String(book.title || "ספר ללא שם"),
    author: String(book.author || ""),
    totalPages,
    startPage,
    currentPage: totalPages ? Math.min(currentPage, totalPages) : currentPage,
    pageLog: book.pageLog && typeof book.pageLog === "object" ? book.pageLog : {},
    createdAt: book.createdAt || new Date().toISOString(),
  };
}

function saveReadingData() {
  localStorage.setItem(READING_STORAGE_KEY, JSON.stringify(readingData));
}

function loadWakeData() {
  try {
    const parsed = JSON.parse(localStorage.getItem(WAKE_STORAGE_KEY) || "null");
    if (parsed && typeof parsed.log === "object") return { log: parsed.log };
  } catch {
    localStorage.removeItem(WAKE_STORAGE_KEY);
  }
  return { log: {} };
}

function saveWakeData() {
  localStorage.setItem(WAKE_STORAGE_KEY, JSON.stringify(wakeData));
}

function applyWakePayload(wake) {
  if (!wake || typeof wake.log !== "object") return;
  wakeData = { log: { ...wakeData.log, ...wake.log } };
  saveWakeData();
}

function formatWakeTime(iso) {
  return new Date(iso).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
}

function wakeMinutes(iso) {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

function renderWake(selected) {
  const panel = document.querySelector("#wakePanel");
  if (!panel) return;
  const isToday = isSameDate(selected, new Date());
  const key = dateKey(selected);
  const saved = wakeData.log[key];
  panel.hidden = !WAKE_DAYS.includes(selected.getDay()) && !saved;
  if (panel.hidden) return;
  const button = panel.querySelector("#wakeButton");
  const status = panel.querySelector("#wakeStatus");
  const avg = panel.querySelector("#wakeAverage");
  status.textContent = saved ? `קמת ב־${formatWakeTime(saved)}` : (isToday ? "עוד לא סימנת שעת קימה היום" : "לא נרשמה שעת קימה ביום הזה");
  button.hidden = !isToday;
  button.textContent = saved ? "עדכון לשעה הנוכחית" : "קמתי ☀️";
  const editButton = panel.querySelector("#wakeEdit");
  const form = panel.querySelector("#wakeForm");
  if (wakeEditingKey !== key) wakeEditingKey = null;
  form.hidden = wakeEditingKey === null;
  editButton.hidden = !form.hidden;
  editButton.textContent = saved ? "עריכת השעה" : "הזנת שעה ידנית";
  const recent = Object.entries(wakeData.log)
    .filter(([day]) => (startOfDay(new Date()) - startOfDay(new Date(day))) / 86400000 < 7)
    .map(([, iso]) => wakeMinutes(iso));
  if (recent.length) {
    const m = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
    avg.textContent = `ממוצע 7 ימים: ${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")} (${recent.length} ימים)`;
  } else {
    avg.textContent = "";
  }
}

function openWakeEditor() {
  const key = dateKey(selectedDate);
  const saved = wakeData.log[key];
  const input = document.querySelector("#wakeInput");
  const minutes = saved ? wakeMinutes(saved) : null;
  input.value = minutes === null ? "" : `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  document.querySelector("#wakeError").textContent = "";
  wakeEditingKey = key;
  renderWake(selectedDate);
  input.focus();
}

function closeWakeEditor() {
  wakeEditingKey = null;
  renderWake(selectedDate);
}

function saveManualWakeTime(event) {
  event.preventDefault();
  if (!wakeEditingKey) return;
  const error = document.querySelector("#wakeError");
  const match = /^(\d{2}):(\d{2})/.exec(document.querySelector("#wakeInput").value);
  if (!match) {
    error.textContent = "צריך לבחור שעה.";
    return;
  }
  const time = parseDateKey(wakeEditingKey);
  time.setHours(Number(match[1]), Number(match[2]), 0, 0);
  if (time > new Date()) {
    error.textContent = "השעה הזאת עוד לא הגיעה.";
    return;
  }
  wakeData.log[wakeEditingKey] = time.toISOString();
  wakeEditingKey = null;
  saveWakeData();
  touchLocalData();
  render();
  scheduleCloudUpload();
}

function recordWakeTime() {
  const key = dateKey(new Date());
  if (wakeData.log[key] && !window.confirm("כבר נרשמה שעת קימה היום. לעדכן לשעה הנוכחית?")) return;
  wakeData.log[key] = new Date().toISOString();
  saveWakeData();
  touchLocalData();
  render();
  scheduleCloudUpload();
}

function bindEvents() {
  document.querySelector("#wakeButton")?.addEventListener("click", recordWakeTime);
  document.querySelector("#wakeEdit")?.addEventListener("click", openWakeEditor);
  document.querySelector("#wakeCancel")?.addEventListener("click", closeWakeEditor);
  document.querySelector("#wakeForm")?.addEventListener("submit", saveManualWakeTime);
  document.querySelector("#openAdd").addEventListener("click", () => openHabitDialog());
  document.querySelector("#openAddSecondary").addEventListener("click", () => openHabitDialog());
  document.querySelector("#closeDialog").addEventListener("click", () => els.dialog.close());
  els.closeStatsDialog.addEventListener("click", () => els.statsDialog.close());
  els.statsPrevMonth.addEventListener("click", () => changeStatsCalendarMonth(-1));
  els.statsNextMonth.addEventListener("click", () => changeStatsCalendarMonth(1));
  els.prevDay.addEventListener("click", () => setSelectedDate(addDays(selectedDate, -1)));
  els.goToday.addEventListener("click", () => setSelectedDate(new Date()));
  els.nextDay.addEventListener("click", () => setSelectedDate(addDays(selectedDate, 1)));
  els.weekStrip.addEventListener("scroll", syncSelectedDateFromStrip, { passive: true });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => setView(tab.dataset.view));
  });

  els.form.addEventListener("submit", handleSave);
  els.habitTypes.forEach((input) => input.addEventListener("change", syncHabitTypeControls));
  els.deleteHabit.addEventListener("click", handleDelete);
  els.archiveHabit.addEventListener("click", handleArchive);
  els.habitDayEditor.querySelectorAll("[data-day-status]").forEach((button) => {
    button.addEventListener("click", () => {
      if (statsSelectedDate) setHabitStatus(statsHabitId, button.dataset.dayStatus, statsSelectedDate, { toggle: false });
    });
  });
  els.connectGoogle.addEventListener("click", handleConnectGoogle);
  els.syncGoogle.addEventListener("click", () => reconcileGoogleCloud({ manual: true }));
  els.restoreBackup.addEventListener("click", handleRestoreBackup);
  els.disconnectGoogle.addEventListener("click", handleDisconnectGoogle);
  els.saveGithubToken.addEventListener("click", handleSaveGithubToken);
  els.uploadCloud.addEventListener("click", () => uploadCloudData({ manual: true }));
  els.downloadCloud.addEventListener("click", downloadCloudData);
  els.openAddBook.addEventListener("click", () => openBookDialog());
  els.closeBookDialog.addEventListener("click", () => els.bookDialog.close());
  els.bookForm.addEventListener("submit", handleBookSave);
  els.deleteBook.addEventListener("click", handleBookDelete);
  els.closePageDialog.addEventListener("click", () => els.pageDialog.close());
  els.pageForm.addEventListener("submit", handlePageUpdate);
  window.addEventListener("pagehide", flushGoogle);
  window.addEventListener("pageshow", flushGoogle);
  window.addEventListener("online", flushGoogle);
  document.addEventListener("visibilitychange", () => {
    flushGoogle();
    if (document.visibilityState === "visible") syncScreenTimeBonus();
  });
}

function buildPickers() {
  els.dayPicker.innerHTML = dayLabels
    .map((label, index) => `<button class="day-toggle" type="button" data-day="${index}">${label}</button>`)
    .join("");

  els.colorPicker.innerHTML = colorOptions
    .map(
      (color) =>
        `<button class="color-toggle" type="button" data-color="${color}" style="--swatch:${color}" aria-label="צבע ${color}"></button>`,
    )
    .join("");

  els.dayPicker.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const day = Number(button.dataset.day);
      selectedDays = selectedDays.includes(day)
        ? selectedDays.filter((item) => item !== day)
        : [...selectedDays, day].sort((a, b) => a - b);
      if (!selectedDays.length) selectedDays = [day];
      syncPickers();
    });
  });

  els.colorPicker.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      selectedColor = button.dataset.color;
      syncPickers();
    });
  });
}

function setView(viewName) {
  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
  document.querySelector(`#view-${viewName}`).classList.add("active");

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === viewName);
  });
}

function render() {
  const today = new Date();
  selectedDate = clampDateToTrackerRange(selectedDate);
  const selected = startOfDay(selectedDate);
  const selectedKey = dateKey(selected);
  const dueSelected = habits.filter((habit) => !habit.archived && isHabitDue(habit, selected));
  const doneSelected = dueSelected.filter((habit) => getRecordStatus(habit, selectedKey) === "done");
  const percent = dueSelected.length ? Math.round((doneSelected.length / dueSelected.length) * 100) : 0;
  const isToday = isSameDate(selected, today);

  els.todayLabel.textContent = formatFullDate(selected);
  els.selectedMonth.textContent = formatMonthYear(selected);
  els.todayTitle.textContent = isToday ? "המשימות של היום" : "סימון יום נבחר";
  els.todaySummary.textContent = dueSelected.length
    ? `${doneSelected.length} מתוך ${dueSelected.length} סומנו בהצלחה ביום הזה`
    : "אין הרגלים מתוכננים ליום הזה.";
  els.todayPercent.textContent = `${percent}%`;
  els.todayRing.style.setProperty("--progress", `${percent * 3.6}deg`);
  const firstAvailableDate = getTrackerStartDate();
  els.prevDay.disabled = isSameDate(selected, firstAvailableDate);
  els.nextDay.disabled = isToday;
  els.goToday.disabled = isToday;

  renderDateStrip(selected, today, firstAvailableDate);
  renderScore(today);
  renderHabitList(els.todayHabits, dueSelected, { todayOnly: true, date: selected });
  renderHabitList(els.allHabits, habits.filter((habit) => !habit.archived), { todayOnly: false, date: today });
  const archived = habits.filter((habit) => habit.archived);
  els.archiveSection.hidden = archived.length === 0;
  els.archiveCount.textContent = archived.length;
  renderHabitList(els.archivedHabits, archived, { todayOnly: false, date: today });
  renderReading(today);
  renderWake(selected);
  renderInsights(today);
  renderCloudPanel();
  saveHabits();
  saveReadingData();
}

function renderScore(today) {
  const summary = getScoreSummary(today);
  els.scoreValue.textContent = summary.score.toLocaleString("he-IL");
  els.scoreDone.textContent = summary.done.toLocaleString("he-IL");
  els.scoreMissed.textContent = summary.missed.toLocaleString("he-IL");
}

function renderReading(today) {
  const stats = getReadingStats(today);
  els.readingScore.textContent = stats.score.toLocaleString("he-IL");
  els.readingTotalPages.textContent = stats.totalPages.toLocaleString("he-IL");
  els.readingElapsedDays.textContent = stats.elapsedDays.toLocaleString("he-IL");
  els.dailyReadingValue.textContent = `${stats.todayPages}/${DAILY_READING_GOAL}`;
  els.dailyReadingSummary.textContent = stats.todayPages >= DAILY_READING_GOAL
    ? `${stats.todayPages} עמודים היום · היעד הושג`
    : `${stats.todayPages} מתוך ${DAILY_READING_GOAL} עמודים`;
  els.dailyReadingBar.style.width = `${Math.min(100, (stats.todayPages / DAILY_READING_GOAL) * 100)}%`;

  els.bookList.innerHTML = "";
  if (!readingData.books.length) {
    els.bookList.innerHTML = `<div class="empty-state">עדיין אין ספרים במעקב. הוסף ספר כדי להתחיל לצבור נקודות קריאה.</div>`;
    return;
  }

  readingData.books.forEach((book) => {
    const pagesRead = Math.max(0, book.currentPage - book.startPage);
    const completed = Boolean(book.totalPages && book.currentPage >= book.totalPages);
    const progress = book.totalPages ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : null;
    const card = document.createElement("article");
    card.className = `book-card${completed ? " completed" : ""}`;
    card.innerHTML = `
      <div class="book-heading">
        <div>
          <h3>${escapeText(book.title)}</h3>
          <p>${book.author ? escapeText(book.author) : "ספר נוכחי"}</p>
        </div>
        <span class="book-status">${completed ? "הושלם" : `${pagesRead} נקודות`}</span>
      </div>
      <div class="book-page-line">
        <strong>עמוד ${book.currentPage.toLocaleString("he-IL")}${book.totalPages ? ` מתוך ${book.totalPages.toLocaleString("he-IL")}` : ""}</strong>
        ${progress === null ? "" : `<span>${progress}%</span>`}
      </div>
      ${progress === null ? "" : `<div class="book-progress" aria-label="${progress}% מהספר"><span style="width:${progress}%"></span></div>`}
      <div class="book-controls">
        <div class="page-stepper" aria-label="עדכון עמוד בצעד אחד">
          <button type="button" data-action="decrease" aria-label="הפחתת עמוד" ${book.currentPage <= 0 ? "disabled" : ""}>−</button>
          <output dir="ltr">${book.currentPage.toLocaleString("he-IL")}</output>
          <button type="button" data-action="increase" aria-label="הוספת עמוד" ${completed ? "disabled" : ""}>+</button>
        </div>
        <div class="book-actions">
          <button class="text-link" type="button" data-action="progress">עדכון עמוד</button>
          <button class="text-link" type="button" data-action="edit">עריכה</button>
        </div>
      </div>
    `;

    card.querySelector('[data-action="decrease"]').addEventListener("click", () => updateBookPage(book.id, book.currentPage - 1));
    card.querySelector('[data-action="increase"]').addEventListener("click", () => updateBookPage(book.id, book.currentPage + 1));
    card.querySelector('[data-action="progress"]').addEventListener("click", () => openPageDialog(book.id));
    card.querySelector('[data-action="edit"]').addEventListener("click", () => openBookDialog(book.id));
    els.bookList.appendChild(card);
  });
}

function getReadingStats(today = new Date()) {
  const totalPages = readingData.books.reduce(
    (sum, book) => sum + Math.max(0, book.currentPage - book.startPage),
    0,
  );
  const elapsedDays = readingData.startedAt
    ? Math.max(0, calendarDayNumber(today) - calendarDayNumber(new Date(readingData.startedAt)))
    : 0;
  const todayKey = dateKey(today);
  const todayPages = Math.max(
    0,
    readingData.books.reduce((sum, book) => sum + (Number(book.pageLog?.[todayKey]) || 0), 0),
  );
  return { totalPages, elapsedDays, todayPages, score: totalPages - elapsedDays * DAILY_READING_GOAL };
}

function openBookDialog(id = null) {
  const book = readingData.books.find((item) => item.id === id);
  els.bookForm.reset();
  els.bookId.value = book?.id ?? "";
  els.bookDialogMode.textContent = book ? "עריכת ספר" : "ספר חדש";
  els.bookTitle.value = book?.title ?? "";
  els.bookAuthor.value = book?.author ?? "";
  els.bookTotalPages.value = book?.totalPages ?? "";
  els.bookInitialPage.value = book?.startPage ?? 0;
  els.bookInitialPageLabel.hidden = Boolean(book);
  els.deleteBook.hidden = !book;
  els.bookDialog.showModal();
  els.bookTitle.focus();
}

function handleBookSave(event) {
  event.preventDefault();
  const id = els.bookId.value || crypto.randomUUID();
  const existing = readingData.books.find((book) => book.id === id);
  const totalPagesValue = Math.max(0, Math.round(Number(els.bookTotalPages.value) || 0));
  const totalPages = totalPagesValue || null;

  if (existing) {
    const previousPage = existing.currentPage;
    existing.title = els.bookTitle.value.trim();
    existing.author = els.bookAuthor.value.trim();
    existing.totalPages = totalPages;
    if (totalPages && existing.currentPage > totalPages) {
      existing.currentPage = totalPages;
      recordBookPageChange(existing, existing.currentPage - previousPage);
    }
  } else {
    const enteredPage = Math.max(0, Math.round(Number(els.bookInitialPage.value) || 0));
    const initialPage = totalPages ? Math.min(enteredPage, totalPages) : enteredPage;
    readingData.books.unshift({
      id,
      title: els.bookTitle.value.trim(),
      author: els.bookAuthor.value.trim(),
      totalPages,
      startPage: initialPage,
      currentPage: initialPage,
      pageLog: {},
      createdAt: new Date().toISOString(),
    });
    if (!readingData.startedAt) readingData.startedAt = new Date().toISOString();
  }

  els.bookDialog.close();
  commitReadingChange();
}

function handleBookDelete() {
  const id = els.bookId.value;
  const book = readingData.books.find((item) => item.id === id);
  if (!book) return;
  if (!window.confirm(`למחוק את “${book.title}” ואת נקודות הקריאה שלו?`)) return;
  readingData.books = readingData.books.filter((item) => item.id !== id);
  els.bookDialog.close();
  commitReadingChange();
}

function openPageDialog(id) {
  const book = readingData.books.find((item) => item.id === id);
  if (!book) return;
  els.pageBookId.value = book.id;
  els.pageBookTitle.textContent = book.title;
  els.bookCurrentPage.value = book.currentPage;
  els.bookCurrentPage.max = book.totalPages ?? "";
  els.pageDialog.showModal();
  els.bookCurrentPage.focus();
  els.bookCurrentPage.select();
}

function handlePageUpdate(event) {
  event.preventDefault();
  updateBookPage(els.pageBookId.value, Number(els.bookCurrentPage.value));
  els.pageDialog.close();
}

function updateBookPage(id, nextPageValue) {
  const book = readingData.books.find((item) => item.id === id);
  if (!book) return;
  let nextPage = Math.max(0, Math.round(Number(nextPageValue) || 0));
  if (book.totalPages) nextPage = Math.min(nextPage, book.totalPages);
  const difference = nextPage - book.currentPage;
  if (!difference) return;
  book.currentPage = nextPage;
  recordBookPageChange(book, difference);
  commitReadingChange();
}

function recordBookPageChange(book, difference) {
  if (!difference) return;
  const key = dateKey(new Date());
  const nextValue = (Number(book.pageLog?.[key]) || 0) + difference;
  book.pageLog = book.pageLog ?? {};
  if (nextValue) book.pageLog[key] = nextValue;
  else delete book.pageLog[key];
}

function commitReadingChange() {
  touchLocalData();
  render();
  scheduleCloudUpload();
}

function scheduleNextDayRefresh() {
  window.clearTimeout(dayRefreshTimer);
  const now = new Date();
  const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  dayRefreshTimer = window.setTimeout(() => {
    render();
    syncScreenTimeBonus();
    scheduleNextDayRefresh();
  }, nextDay.getTime() - now.getTime());
}

function renderDateStrip(selected, today, firstAvailableDate) {
  els.weekStrip.innerHTML = "";

  for (let day = startOfDay(firstAvailableDate); day <= startOfDay(today); day = addDays(day, 1)) {
    const key = dateKey(day);
    const due = habits.filter((habit) => !habit.archived && isHabitDue(habit, day));
    const done = due.filter((habit) => getRecordStatus(habit, key) === "done");
    const pill = document.createElement("button");
    pill.className = "day-pill";
    pill.type = "button";
    pill.classList.toggle("selected", key === dateKey(selected));
    pill.classList.toggle("today", key === dateKey(today));
    pill.classList.toggle("done", due.length > 0 && done.length === due.length);
    pill.dataset.date = key;
    pill.setAttribute("aria-label", `בחירת ${formatFullDate(day)}`);
    pill.innerHTML = `<span>${dayLabels[day.getDay()]}</span><strong>${day.getDate()}</strong>`;
    pill.addEventListener("click", () => setSelectedDate(day));
    els.weekStrip.appendChild(pill);
  }

  window.requestAnimationFrame(() => {
    dateStripProgrammaticScrollUntil = Date.now() + 450;
    els.weekStrip.querySelector(".day-pill.selected")?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  });
}

function syncSelectedDateFromStrip() {
  if (Date.now() < dateStripProgrammaticScrollUntil) return;
  window.clearTimeout(dateStripScrollTimer);
  dateStripScrollTimer = window.setTimeout(() => {
    const stripBounds = els.weekStrip.getBoundingClientRect();
    const stripCenter = stripBounds.left + stripBounds.width / 2;
    const closest = [...els.weekStrip.querySelectorAll(".day-pill")].reduce(
      (nearest, pill) => {
        const bounds = pill.getBoundingClientRect();
        const distance = Math.abs(bounds.left + bounds.width / 2 - stripCenter);
        return !nearest || distance < nearest.distance ? { pill, distance } : nearest;
      },
      null,
    );
    const nextKey = closest?.pill.dataset.date;
    if (nextKey && nextKey !== dateKey(selectedDate)) setSelectedDate(new Date(`${nextKey}T00:00:00`));
  }, 120);
}

function renderHabitList(container, items, options) {
  container.innerHTML = "";

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">אין כאן הרגלים עדיין. אפשר להוסיף הרגל קטן וברור בלחיצה על +.</div>`;
    return;
  }

  const listDate = startOfDay(options.date ?? new Date());
  const key = dateKey(listDate);
  const statusWeight = { done: 0, missed: 1, none: 2 };
  const orderedItems = options.todayOnly
    ? [...items].sort((left, right) => statusWeight[getRecordStatus(left, key)] - statusWeight[getRecordStatus(right, key)])
    : items;

  orderedItems.forEach((habit) => {
    const canMark = !habit.archived && isHabitDue(habit, listDate) && !isFutureDate(listDate);
    const status = getRecordStatus(habit, key);
    const done = status === "done";
    const missed = status === "missed";
    const card = document.createElement("article");
    card.className = "habit-card";
    card.style.setProperty("--habit-color", habit.color);

    const daysText = habit.days.length === 7 ? "כל יום" : habit.days.map((day) => dayLabels[day]).join(", ");
    const note = habit.note ? ` · ${escapeText(habit.note)}` : "";
    const doneLabel = canMark ? (done ? "ביטול סימון בוצע" : "סימון כבוצע") : "ההרגל לא מתוכנן ליום הזה";
    const missedLabel = canMark ? (missed ? "ביטול סימון X" : "סימון X") : "ההרגל לא מתוכנן ליום הזה";
    const stats = getHabitStats(habit);

    card.innerHTML = `
      <div class="habit-actions">
        <button class="habit-mark ${done ? "done" : ""}" type="button" data-action="done" aria-label="${doneLabel}" ${canMark ? "" : "disabled"}>
          <span aria-hidden="true">✓</span>
        </button>
        ${habit.isBonus ? "" : `
          <button class="habit-mark miss ${missed ? "missed" : ""}" type="button" data-action="missed" aria-label="${missedLabel}" ${canMark ? "" : "disabled"}>
            <span aria-hidden="true">×</span>
          </button>
        `}
      </div>
      <div class="habit-title">
        <div class="habit-name-row">
          <h3>${escapeText(habit.name)}</h3>
          ${habit.isBonus ? '<span class="bonus-label">בונוס</span>' : ""}
        </div>
        <p>${habit.time} · ${daysText}${note}</p>
      </div>
      <div class="habit-meta">
        <span class="streak">${habit.trackingMode === "percentage" ? `${formatPercent(stats.successPercent)}% הצלחה` : `${stats.currentStreak} ימים`}</span>
        <button class="text-link" type="button">עריכה</button>
        <button class="text-link" type="button" data-action="stats">פרטים וסימון ימים</button>
      </div>
    `;

    card.querySelector('[data-action="done"]').addEventListener("click", () => setHabitStatus(habit.id, "done", listDate));
    card.querySelector('[data-action="missed"]')?.addEventListener("click", () => setHabitStatus(habit.id, "missed", listDate));
    card.querySelector(".text-link").addEventListener("click", () => openHabitDialog(habit.id));
    card.querySelector('[data-action="stats"]').addEventListener("click", () => openStatsDialog(habit.id));

    if (!options.todayOnly || isHabitDue(habit, listDate)) {
      container.appendChild(card);
    }
  });
}

function renderInsights(today) {
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(today, -index));
  const dueInWeek = weekDates.flatMap((day) => habits.filter((habit) => isHabitDue(habit, day)).map((habit) => [habit, day]));
  const doneInWeek = dueInWeek.filter(([habit, day]) => getRecordStatus(habit, dateKey(day)) === "done").length;
  const weekPercent = dueInWeek.length ? Math.round((doneInWeek / dueInWeek.length) * 100) : 0;
  const streakHabits = habits.filter((habit) => habit.trackingMode !== "percentage");
  const bestHabit = [...streakHabits].sort((a, b) => getHabitStats(b).currentStreak - getHabitStats(a).currentStreak)[0];
  const totalDone = habits.reduce((sum, habit) => sum + countRecords(habit, "done"), 0);
  const activeDays = new Set(
    habits.flatMap((habit) => Object.entries(habit.records).filter(([, record]) => isDoneRecord(record)).map(([key]) => key)),
  ).size;

  els.statsGrid.innerHTML = `
    <div class="stat-card"><strong>${weekPercent}%</strong><span>השלמה בשבעת הימים האחרונים</span></div>
    <div class="stat-card"><strong>${bestHabit ? getHabitStats(bestHabit).currentStreak : 0}</strong><span>הרצף הארוך הפעיל ביותר</span></div>
    <div class="stat-card"><strong>${totalDone}</strong><span>סימונים שבוצעו בסך הכל</span></div>
    <div class="stat-card"><strong>${activeDays}</strong><span>ימים עם התקדמות</span></div>
  `;

  renderMonth(today);
}

function renderMonth(today) {
  const monthName = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(today);
  els.monthTitle.textContent = monthName;
  els.monthGrid.innerHTML = "";

  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  for (let blank = 0; blank < first.getDay(); blank += 1) {
    els.monthGrid.appendChild(document.createElement("span"));
  }

  for (let dayNumber = 1; dayNumber <= last.getDate(); dayNumber += 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), dayNumber);
    const key = dateKey(day);
    const hasProgress = habits.some((habit) => getRecordStatus(habit, key) === "done");
    const cell = document.createElement("div");
    cell.className = "calendar-day";
    cell.classList.toggle("has-progress", hasProgress);
    cell.classList.toggle("today", key === dateKey(today));
    cell.textContent = dayNumber;
    els.monthGrid.appendChild(cell);
  }
}

function setHabitStatus(id, nextStatus, date = selectedDate, { toggle = true } = {}) {
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;
  const targetDate = startOfDay(date);
  if (!isHabitDue(habit, targetDate) || isFutureDate(targetDate) || targetDate < getHabitStartDate(habit)) return;
  if (!["done", "missed", "none"].includes(nextStatus) || (habit.isBonus && nextStatus === "missed")) return;
  const key = dateKey(targetDate);
  const currentStatus = getRecordStatus(habit, key);
  if (nextStatus === "none" || (toggle && currentStatus === nextStatus)) {
    delete habit.records[key];
  } else {
    habit.records[key] = nextStatus === "done" ? true : "missed";
  }
  stampHabitRecord(habit, key);
  touchLocalData();
  render();
  scheduleCloudUpload();
  if (els.statsDialog.open && statsHabitId === id) renderStatsDialog();
}

function setSelectedDate(date) {
  selectedDate = clampDateToTrackerRange(date);
  render();
}

function openStatsDialog(id) {
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;
  statsHabitId = habit.id;
  statsCalendarMonth = startOfMonth(new Date());
  statsSelectedDate = null;
  renderStatsDialog();
  els.statsDialog.showModal();
}

function renderStatsDialog() {
  const habit = habits.find((item) => item.id === statsHabitId);
  if (!habit) return;
  const stats = getHabitStats(habit);
  els.statsHabitName.textContent = habit.name;
  if (habit.trackingMode === "percentage") {
    els.habitStatsGrid.innerHTML = `
      <div class="stat-card"><strong>${formatPercent(stats.successPercent)}%</strong><span>אחוז הצלחה כולל</span></div>
      <div class="stat-card"><strong>${formatPercent(stats.last30Percent)}%</strong><span>הצלחה ב־30 ימים</span></div>
      <div class="stat-card"><strong>${stats.doneCount}</strong><span>סך הצלחות</span></div>
      <div class="stat-card"><strong>${stats.missedCount}</strong><span>סימוני X</span></div>
      <div class="stat-card"><strong>${stats.markedCount}</strong><span>ימים בחישוב</span></div>
      <div class="stat-card"><strong>${habit.isBonus ? "בונוס" : habit.countsTowardScore ? "כן" : "לא"}</strong><span>נכלל בניקוד</span></div>
    `;
    els.goalList.innerHTML = GOAL_DAYS.map((period) => {
      const percent = getSuccessPercentForPeriod(habit, period);
      return `
        <div class="goal-row ${percent === 100 ? "reached" : ""}">
          <div>
            <strong>${period} ימים אחרונים</strong>
            <span>${formatPercent(percent)}% הצלחה</span>
          </div>
          <div class="goal-bar" aria-label="${formatPercent(percent)}% הצלחה ב־${period} ימים אחרונים">
            <span style="width:${percent}%"></span>
          </div>
        </div>
      `;
    }).join("");
  } else {
    els.habitStatsGrid.innerHTML = `
      <div class="stat-card"><strong>${stats.currentStreak}</strong><span>רצף נוכחי</span></div>
      <div class="stat-card"><strong>${stats.bestStreak}</strong><span>רצף שיא</span></div>
      <div class="stat-card"><strong>${formatPercent(stats.last30Percent)}%</strong><span>הצלחה ב־30 ימים</span></div>
      <div class="stat-card"><strong>${stats.doneCount}</strong><span>סך הצלחות</span></div>
      <div class="stat-card"><strong>${stats.missedCount}</strong><span>סימוני X</span></div>
      <div class="stat-card"><strong>${stats.activeDays}</strong><span>ימים פעילים</span></div>
    `;
    els.goalList.innerHTML = GOAL_DAYS.map((goal) => {
      const progress = Math.min(stats.currentStreak, goal);
      const percent = Math.round((progress / goal) * 100);
      const reached = stats.currentStreak >= goal;
      return `
        <div class="goal-row ${reached ? "reached" : ""}">
          <div>
            <strong>${goal} ימים ברצף</strong>
            <span>${reached ? "הושג" : `${progress} מתוך ${goal}`}</span>
          </div>
          <div class="goal-bar" aria-label="התקדמות ליעד ${goal} ימים">
            <span style="width:${percent}%"></span>
          </div>
        </div>
      `;
    }).join("");
  }
  renderHabitCalendar();
  renderHabitDayEditor();
}

function changeStatsCalendarMonth(amount) {
  const habit = habits.find((item) => item.id === statsHabitId);
  if (!habit) return;
  const firstMonth = startOfMonth(getHabitStartDate(habit));
  const currentMonth = startOfMonth(new Date());
  const requestedMonth = addMonths(statsCalendarMonth, amount);
  if (requestedMonth < firstMonth || requestedMonth > currentMonth) return;
  statsCalendarMonth = requestedMonth;
  statsSelectedDate = null;
  renderHabitCalendar();
  renderHabitDayEditor();
}

function renderHabitCalendar() {
  const habit = habits.find((item) => item.id === statsHabitId);
  if (!habit) return;

  const monthStart = startOfMonth(statsCalendarMonth);
  const habitStart = startOfDay(getHabitStartDate(habit));
  const firstMonth = startOfMonth(habitStart);
  const today = startOfDay(new Date());
  const currentMonth = startOfMonth(today);
  const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const monthName = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(monthStart);

  els.habitCalendarTitle.textContent = monthName;
  els.habitCalendarWeekdays.innerHTML = dayLabels.map((label) => `<span>${label}</span>`).join("");
  els.statsPrevMonth.disabled = monthStart <= firstMonth;
  els.statsNextMonth.disabled = monthStart >= currentMonth;

  const cells = [];
  for (let index = 0; index < monthStart.getDay(); index += 1) {
    cells.push('<span class="habit-calendar-day outside" aria-hidden="true"></span>');
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
    const key = dateKey(date);
    const recordStatus = getRecordStatus(habit, key);
    let status = "unmarked";
    let marker = "–";
    let statusLabel = "לא סומן";

    if (date < habitStart) {
      status = "unavailable";
      marker = "";
      statusLabel = "לפני תחילת ההרגל";
    } else if (date > today) {
      status = "unavailable";
      marker = "";
      statusLabel = "יום עתידי";
    } else if (!isHabitDue(habit, date)) {
      status = "not-due";
      marker = "";
      statusLabel = "ההרגל לא מתוכנן ליום זה";
    } else if (recordStatus === "done") {
      status = "done";
      marker = "✓";
      statusLabel = "הצלחה";
    } else if (recordStatus === "missed") {
      status = "missed";
      marker = "×";
      statusLabel = "כישלון";
    }

    const todayClass = isSameDate(date, today) ? " today" : "";
    const ariaLabel = `${formatFullDate(date)}, ${statusLabel}`;
    const canEdit = date >= habitStart && date <= today && isHabitDue(habit, date);
    const selectedClass = statsSelectedDate && isSameDate(date, statsSelectedDate) ? " selected" : "";
    cells.push(`
      <button type="button" class="habit-calendar-day ${status}${todayClass}${selectedClass}" data-date="${key}" aria-label="${ariaLabel}" aria-pressed="${Boolean(selectedClass)}" ${canEdit ? "" : "disabled"}>
        <b>${day}</b>
        <small aria-hidden="true">${marker}</small>
      </button>
    `);
  }

  els.habitCalendarGrid.innerHTML = cells.join("");
  els.habitCalendarGrid.querySelectorAll("button:not(:disabled)").forEach((button) => {
    button.addEventListener("click", () => {
      statsSelectedDate = parseDateKey(button.dataset.date);
      renderHabitCalendar();
      renderHabitDayEditor();
    });
  });
}

function renderHabitDayEditor() {
  const habit = habits.find((item) => item.id === statsHabitId);
  els.habitDayEditor.hidden = !habit || !statsSelectedDate;
  if (!habit || !statsSelectedDate) return;
  const status = getRecordStatus(habit, dateKey(statsSelectedDate));
  els.habitDayLabel.textContent = formatFullDate(statsSelectedDate);
  els.habitDayStatus.textContent = status === "done" ? "סומן כבוצע" : status === "missed" ? "סומן X" : "עדיין לא סומן";
  els.habitDayEditor.querySelectorAll("[data-day-status]").forEach((button) => {
    button.hidden = habit.isBonus && button.dataset.dayStatus === "missed";
    button.setAttribute("aria-pressed", String(button.dataset.dayStatus === status));
  });
}

function handleArchive() {
  const habit = habits.find((item) => item.id === els.habitId.value);
  if (!habit) return;
  habit.archived = !habit.archived;
  els.dialog.close();
  touchLocalData();
  render();
  scheduleCloudUpload();
}

function openHabitDialog(id = null) {
  const habit = habits.find((item) => item.id === id);
  els.form.reset();
  els.habitId.value = habit?.id ?? "";
  els.dialogMode.textContent = habit ? "עריכת הרגל" : "הרגל חדש";
  els.deleteHabit.hidden = !habit;
  els.archiveHabit.hidden = !habit;
  els.archiveHabit.textContent = habit?.archived ? "החזרה מהארכיון" : "העברה לארכיון";
  selectedDays = habit ? [...habit.days] : [0, 1, 2, 3, 4, 5, 6];
  selectedColor = habit?.color ?? colorOptions[0];
  els.habitName.value = habit?.name ?? "";
  els.habitTime.value = habit?.time ?? "בוקר";
  els.habitNote.value = habit?.note ?? "";
  const trackingMode = habit?.trackingMode ?? "streak";
  els.habitTrackingModes.forEach((input) => {
    input.checked = input.value === trackingMode;
  });
  const habitType = habit?.isBonus ? "bonus" : "regular";
  els.habitTypes.forEach((input) => {
    input.checked = input.value === habitType;
  });
  els.habitCountsTowardScore.checked = habit?.countsTowardScore ?? true;
  syncHabitTypeControls();
  syncPickers();
  els.dialog.showModal();
  els.habitName.focus();
}

function syncPickers() {
  els.dayPicker.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", selectedDays.includes(Number(button.dataset.day)));
  });

  els.colorPicker.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.color === selectedColor);
  });
}

function syncHabitTypeControls() {
  const isBonus = [...els.habitTypes].some((input) => input.checked && input.value === "bonus");
  if (isBonus) els.habitCountsTowardScore.checked = true;
  els.habitCountsTowardScore.disabled = isBonus;
}

function handleSave(event) {
  event.preventDefault();
  const id = els.habitId.value || crypto.randomUUID();
  const existing = habits.find((habit) => habit.id === id);
  const isBonus = [...els.habitTypes].some((input) => input.checked && input.value === "bonus");
  const nextHabit = {
    ...existing,
    id,
    name: els.habitName.value.trim(),
    time: els.habitTime.value,
    note: els.habitNote.value.trim(),
    days: selectedDays,
    color: selectedColor,
    trackingMode: [...els.habitTrackingModes].find((input) => input.checked)?.value ?? "streak",
    isBonus,
    countsTowardScore: isBonus ? true : els.habitCountsTowardScore.checked,
    records: existing?.records ?? {},
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  habits = existing ? habits.map((habit) => (habit.id === id ? nextHabit : habit)) : [nextHabit, ...habits];
  if (deletedHabits[id]) {
    delete deletedHabits[id];
    saveDeletedHabits();
  }
  els.dialog.close();
  touchLocalData();
  render();
  scheduleCloudUpload();
}

function handleDelete() {
  const id = els.habitId.value;
  if (!id) return;
  habits = habits.filter((habit) => habit.id !== id);
  deletedHabits[id] = new Date().toISOString();
  saveDeletedHabits();
  els.dialog.close();
  touchLocalData();
  render();
  scheduleCloudUpload();
}

function initializeGoogleCloud() {
  const firebase = window.retzefFirebase;
  if (!firebase) {
    window.addEventListener("retzef-firebase-ready", initializeGoogleCloud, { once: true });
    return;
  }

  googleCloudReady = firebase.configured;
  if (!firebase.configured) {
    setGoogleCloudStatus("החיבור ל־Google עדיין לא הושלם.", "error");
    updateGoogleCloudPanel();
    syncScreenTimeBonus();
    return;
  }

  firebase.onUserChanged((user) => {
    if (googleUser?.uid !== user?.uid) {
      googlePending = false;
      window.clearTimeout(googleTimer);
      syncHint("");
    }
    googleUser = user;
    updateGoogleCloudPanel();
    if (user) {
      // Mobile account pickers can keep the popup promise pending after auth succeeds.
      // The auth state is authoritative, so unblock cloud loading as soon as it changes.
      if (googleBusy) setGoogleBusy(false);
      reconcileGoogleCloud({ manual: false });
    } else if (!user && !googleBusy) {
      setGoogleCloudStatus("לא מחובר. אפשר להתחבר עם חשבון Google כדי לסנכרן בין המכשירים.", "idle");
      firebase.authReady.then((settledUser) => {
        if (!settledUser) syncScreenTimeBonus();
      });
    }
  });
}

async function handleConnectGoogle() {
  const firebase = window.retzefFirebase;
  if (!firebase?.configured || googleBusy) return;

  setGoogleBusy(true);
  setGoogleCloudStatus("פותח התחברות מאובטחת של Google...", "idle");
  try {
    googleUser = await firebase.signIn();
    updateGoogleCloudPanel();
  } catch (error) {
    setGoogleCloudStatus(`ההתחברות נכשלה: ${friendlyFirebaseError(error)}`, "error");
    return;
  } finally {
    setGoogleBusy(false);
  }

  await reconcileGoogleCloud({ manual: false });
}

async function handleDisconnectGoogle() {
  const firebase = window.retzefFirebase;
  if (!firebase || googleBusy) return;
  setGoogleBusy(true);
  try {
    await firebase.signOut();
    googleUser = null;
    setGoogleCloudStatus("התנתקת מ־Google. הנתונים נשארו שמורים במכשיר.", "idle");
  } catch (error) {
    setGoogleCloudStatus(`ההתנתקות נכשלה: ${friendlyFirebaseError(error)}`, "error");
  } finally {
    setGoogleBusy(false);
    updateGoogleCloudPanel();
  }
}

async function reconcileGoogleCloud({ manual }) {
  const firebase = window.retzefFirebase;
  if (!firebase?.configured || !googleUser || googleBusy) return;

  setGoogleBusy(true);
  setGoogleCloudStatus("מסנכרן עם Google...", "idle");
  try {
    const remote = await firebase.download();

    if (!remote) {
      googleCloudHydrated = true;
      await firebase.upload(createCloudPayload());
      setGoogleCloudStatus("נוצר גיבוי ראשון ב־Google.", "ok");
      return;
    }

    if (!Array.isArray(remote.habits)) throw new Error("נתוני הענן אינם תקינים.");

    // Merge instead of picking a winner: the cloud may hold check-ins this
    // device has not seen, and this device may hold check-ins that another
    // client erased by writing an older copy of the whole document.
    const localPayload = createCloudPayload();
    const merged = mergeCloudPayloads(remote, localPayload);
    googleCloudHydrated = true;

    if (cloudPayloadsMatch(merged, remote)) {
      applyCloudPayload(remote);
      setGoogleCloudStatus("ההרגלים שלך נטענו מ־Google.", "ok");
      return;
    }

    if (cloudPayloadsMatch(merged, localPayload)) {
      await firebase.upload(localPayload);
      setGoogleCloudStatus("הנתונים המלאים יותר מהמכשיר נשמרו ב־Google.", "ok");
      return;
    }

    merged.updatedAt = new Date().toISOString();
    applyCloudPayload(merged);
    await firebase.upload(createCloudPayload());
    setGoogleCloudStatus(
      manual ? "הנתונים אוחדו ונשמרו ב־Google." : "הנתונים אוחדו עם Google.",
      "ok",
    );
  } catch (error) {
    setGoogleCloudStatus(`הסנכרון נכשל: ${friendlyFirebaseError(error)}`, "error");
  } finally {
    setGoogleBusy(false);
    updateGoogleCloudPanel();
    await syncScreenTimeBonus();
  }
}

async function uploadGoogleData({ manual }) {
  const firebase = window.retzefFirebase;
  if (!firebase?.configured || !googleUser || googleBusy || !googleCloudHydrated) return;

  setGoogleBusy(true);
  const owner = googleUser.uid;
  googlePending = false;
  syncHint("מסנכרן…");
  if (manual) setGoogleCloudStatus("שומר ב־Google...", "idle");
  try {
    const merged = await firebase.upload(createCloudPayload());
    if (googleUser?.uid !== owner || googlePending) return;
    if (merged && !cloudPayloadsMatch(merged, createCloudPayload())) applyCloudPayload(merged);
    syncHint("✓ סונכרן בענן");
    setGoogleCloudStatus(manual ? "נשמר ב־Google בהצלחה." : "סונכרן עם Google.", "ok");
  } catch (error) {
    if (googleUser?.uid !== owner) return;
    syncHint("הסנכרון נכשל");
    setGoogleCloudStatus(`השמירה ב־Google נכשלה: ${friendlyFirebaseError(error)}`, "error");
  } finally {
    setGoogleBusy(false);
    updateGoogleCloudPanel();
  }
}

function createCloudPayload() {
  const updatedAt = localStorage.getItem(LOCAL_UPDATED_KEY) || new Date().toISOString();
  localStorage.setItem(LOCAL_UPDATED_KEY, updatedAt);
  return {
    app: "retzef",
    version: 5,
    updatedAt,
    habits,
    reading: readingData,
    wake: wakeData,
    deletedHabits,
  };
}

function applyCloudPayload(payload) {
  saveLocalBackup();
  deletedHabits = mergeDeletedHabits(deletedHabits, payload.deletedHabits);
  saveDeletedHabits();
  const normalizedHabits = normalizeHabits(payload.habits).filter((habit) => !deletedHabits[habit.id]);
  const migrated = JSON.stringify(normalizedHabits) !== JSON.stringify(payload.habits);
  habits = normalizedHabits;
  applyReadingPayload(payload.reading);
  applyWakePayload(payload.wake);
  localStorage.setItem(LOCAL_UPDATED_KEY, migrated ? new Date().toISOString() : payload.updatedAt || new Date().toISOString());
  saveHabits();
  saveReadingData();
  render();
  if (migrated) scheduleCloudUpload();
}

function applyReadingPayload(reading) {
  if (!Array.isArray(reading?.books)) return;
  readingData = {
    startedAt: reading.startedAt ?? null,
    books: reading.books.map(normalizeBook),
  };
}

function isStarterOnlyHabitData(items) {
  const starterNames = new Set(["שתיית מים", "הליכה קצרה", "קריאה"]);
  const manualHabits = items.filter((habit) => habit.automation?.type !== SCREEN_TIME_AUTOMATION_TYPE);
  return manualHabits.length === starterNames.size
    && manualHabits.every((habit) => starterNames.has(habit.name) && Object.keys(habit.records ?? {}).length === 0);
}

function isStarterHabit(habit) {
  return ["שתיית מים", "הליכה קצרה", "קריאה"].includes(habit.name)
    && Object.keys(habit.records ?? {}).length === 0;
}

function saveLocalBackup() {
  const savedHabits = localStorage.getItem(STORAGE_KEY);
  if (!savedHabits) return;

  try {
    const habitsSnapshot = JSON.parse(savedHabits);
    if (!Array.isArray(habitsSnapshot)) return;
    const readingSnapshot = JSON.parse(localStorage.getItem(READING_STORAGE_KEY) || '{"startedAt":null,"books":[]}');
    const signature = JSON.stringify({ habits: habitsSnapshot, reading: readingSnapshot });
    const existing = JSON.parse(localStorage.getItem(LOCAL_BACKUPS_KEY) || "[]");
    if (existing[0]?.signature === signature) return;

    const backups = [{
      updatedAt: localStorage.getItem(LOCAL_UPDATED_KEY) || new Date().toISOString(),
      habits: habitsSnapshot,
      reading: readingSnapshot,
      signature,
    }, ...existing].slice(0, 15);
    localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(backups));
  } catch {
    // A damaged local value should never block the app or cloud recovery.
  }
}

function touchLocalData() {
  saveLocalBackup();
  localStorage.setItem(LOCAL_UPDATED_KEY, new Date().toISOString());
}

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

async function restoreFromRecoveryLink() {
  const recoveryKey = new URLSearchParams(window.location.hash.slice(1)).get("recovery");
  if (!recoveryKey || !window.crypto?.subtle) return false;
  return restoreFromRecoveryKey(recoveryKey, { clearUrl: true });
}

function recoveryKeyFromInput(value) {
  const input = String(value || "").trim();
  if (!input) return "";
  const match = input.match(/[?#&]recovery=([^&#\s]+)/);
  return decodeURIComponent(match?.[1] || input).trim();
}

async function handleRestoreBackup() {
  let recoveryKey = "";
  try {
    recoveryKey = recoveryKeyFromInput(await navigator.clipboard?.readText());
  } catch {
    // Clipboard access is not available in every installed web app.
  }

  if (!recoveryKey) {
    recoveryKey = recoveryKeyFromInput(window.prompt("הדבק את קישור השחזור או את קוד השחזור:"));
  }
  if (!recoveryKey) return;
  await restoreFromRecoveryKey(recoveryKey, { clearUrl: false });
}

async function restoreFromRecoveryKey(recoveryKey, { clearUrl }) {
  if (!window.crypto?.subtle) return false;

  try {
    const response = await fetch(`${RECOVERY_ARTIFACT}?v=1`, { cache: "no-store" });
    if (!response.ok) throw new Error("לא נמצא קובץ שחזור.");
    const envelope = await response.json();
    const key = await crypto.subtle.importKey("raw", decodeBase64Url(recoveryKey), { name: "AES-GCM" }, false, ["decrypt"]);
    const bytes = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: decodeBase64Url(envelope.iv) },
      key,
      decodeBase64Url(envelope.ciphertext),
    );
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (payload?.app !== "retzef-recovery" || !Array.isArray(payload.habits)) throw new Error("תוכן השחזור אינו תקין.");

    const recoveredHabits = normalizeHabits(payload.habits);
    const recoveredNames = new Set(recoveredHabits.map((habit) => habit.name));
    const retainedHabits = habits.filter((habit) => (
      habit.automation?.type === SCREEN_TIME_AUTOMATION_TYPE
      || (!isStarterHabit(habit) && !recoveredNames.has(habit.name))
    ));

    saveLocalBackup();
    habits = normalizeHabits([...recoveredHabits, ...retainedHabits]);
    if (Array.isArray(payload.reading?.books)) applyReadingPayload(payload.reading);
  applyWakePayload(payload.wake);
    touchLocalData();
    saveHabits();
    saveReadingData();
    render();
    if (clearUrl) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    setGoogleCloudStatus("הגיבוי שוחזר למכשיר הזה. הוא יישמר גם בענן לאחר החיבור.", "ok");
    scheduleCloudUpload();
    return true;
  } catch (error) {
    console.warn("Recovery link failed", error);
    setGoogleCloudStatus("קוד השחזור לא נקרא. נסה להדביק את הקישור המלא שוב.", "error");
    return false;
  }
}

async function syncScreenTimeBonus() {
  if (screenTimeSyncPromise) return screenTimeSyncPromise;
  screenTimeSyncPromise = performScreenTimeSync();

  try {
    return await screenTimeSyncPromise;
  } finally {
    screenTimeSyncPromise = null;
  }
}

async function performScreenTimeSync() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(SCREEN_TIME_ENDPOINT, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Screen Time sync failed (${response.status})`);

    const payload = await response.json();
    if (!payload?.ok || Number(payload.thresholdHours) !== 3) {
      throw new Error(payload?.error || "Screen Time response is invalid");
    }

    const todayKey = dateKey(new Date());
    const isValidPastDate = (key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && key <= todayKey;
    const measuredDates = [...new Set((payload.measuredDates ?? []).map(String).filter(isValidPastDate))].sort();
    const successDates = [...new Set((payload.successDates ?? []).map(String).filter(isValidPastDate))].sort();
    const successSet = new Set(successDates);
    const existingIndex = habits.findIndex((habit) =>
      habit.id === SCREEN_TIME_HABIT_ID
      || habit.automation?.type === SCREEN_TIME_AUTOMATION_TYPE
      || habit.name === SCREEN_TIME_HABIT_NAME,
    );
    const existing = existingIndex >= 0 ? habits[existingIndex] : null;
    const records = { ...(existing?.records ?? {}) };
    const previouslySynced = Array.isArray(existing?.automation?.syncedSuccessDates)
      ? existing.automation.syncedSuccessDates.map(String)
      : [];

    const recordStamps = { ...(existing?.[RECORD_STAMPS_KEY] ?? {}) };
    const syncStamp = new Date().toISOString();
    previouslySynced.forEach((key) => {
      if (!successSet.has(key) && isDoneRecord(records[key])) {
        delete records[key];
        recordStamps[key] = syncStamp;
      }
    });
    successDates.forEach((key) => {
      if (records[key] !== "done") recordStamps[key] = syncStamp;
      records[key] = "done";
    });

    const firstMeasuredDate = measuredDates[0] || todayKey;
    const nextHabit = normalizeHabit({
      ...(existing ?? {}),
      id: existing?.id || SCREEN_TIME_HABIT_ID,
      name: existing?.name || SCREEN_TIME_HABIT_NAME,
      time: existing?.time || "גמיש",
      note: existing?.note || "מתעדכן אוטומטית מ־Screen Time",
      days: existing?.days || [0, 1, 2, 3, 4, 5, 6],
      color: existing?.color || "#d7a528",
      trackingMode: "percentage",
      isBonus: true,
      countsTowardScore: true,
      records,
      [RECORD_STAMPS_KEY]: recordStamps,
      createdAt: existing?.createdAt || `${firstMeasuredDate}T00:00:00`,
      automation: {
        type: SCREEN_TIME_AUTOMATION_TYPE,
        thresholdHours: 3,
        sourceFileId: "1aWX3cTO9io576eCRU9DysCW50IX7ivfM",
        sourceUpdatedAt: String(payload.sourceUpdatedAt || ""),
        syncedSuccessDates: successDates,
      },
    });

    if (existing && JSON.stringify(nextHabit) === JSON.stringify(existing)) return false;
    if (existingIndex >= 0) habits = habits.map((habit, index) => (index === existingIndex ? nextHabit : habit));
    else habits = [nextHabit, ...habits];

    touchLocalData();
    render();
    scheduleCloudUpload();
    return true;
  } catch (error) {
    console.warn("Screen Time sync unavailable", error);
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}

function updateGoogleCloudPanel() {
  const connected = Boolean(googleUser);
  els.googleAccount.hidden = !connected;
  els.connectGoogle.hidden = connected;
  els.syncGoogle.hidden = !connected;
  els.restoreBackup.hidden = !isStarterOnlyHabitData(habits);
  els.disconnectGoogle.hidden = !connected;
  els.connectGoogle.disabled = googleBusy || !googleCloudReady;
  els.syncGoogle.disabled = googleBusy;
  els.restoreBackup.disabled = googleBusy;
  els.disconnectGoogle.disabled = googleBusy;
  els.connectGoogle.parentElement.classList.toggle("connected", connected);

  if (connected) {
    els.googleName.textContent = googleUser.displayName || "חשבון Google";
    els.googleEmail.textContent = googleUser.email || "";
    els.googleAvatar.src = googleUser.photoURL || "";
  }
}

function setGoogleBusy(value) {
  googleBusy = value;
  if (!value && googlePending) queueMicrotask(flushGoogle);
  updateGoogleCloudPanel();
}

function setGoogleCloudStatus(message, state) {
  els.googleCloudStatus.textContent = message;
  els.googleCloudStatus.dataset.state = state;
}

function friendlyFirebaseError(error) {
  const code = error?.code ?? "";
  if (code.includes("popup-closed-by-user")) return "חלון ההתחברות נסגר לפני הסיום.";
  if (code.includes("popup-blocked")) return "הדפדפן חסם את חלון ההתחברות.";
  if (code.includes("cancelled-popup-request")) return "חלון התחברות אחר כבר פתוח.";
  if (code.includes("web-storage-unsupported")) return "הדפדפן חוסם שמירת התחברות. יש לאפשר קובצי Cookie.";
  if (code.includes("operation-not-supported-in-this-environment")) {
    return "לא ניתן לפתוח התחברות במצב הגלישה הנוכחי. יש לפתוח את האתר ישירות ב־Safari.";
  }
  if (code.includes("unauthorized-domain")) return "כתובת האפליקציה עדיין לא מורשית ב־Firebase.";
  if (code.includes("permission-denied")) return "אין הרשאה לקרוא או לשמור את הנתונים.";
  if (code.includes("network-request-failed") || code.includes("unavailable")) return "אין כרגע חיבור תקין לאינטרנט.";
  return error?.message || "אירעה שגיאה לא צפויה.";
}

function renderCloudPanel() {
  const hasToken = Boolean(getGitHubToken());
  const gistId = localStorage.getItem(CLOUD_GIST_KEY);
  els.githubToken.placeholder = hasToken ? "Token שמור במכשיר הזה" : "Token עם הרשאת gist";
  els.uploadCloud.disabled = cloudBusy || !hasToken;
  els.downloadCloud.disabled = cloudBusy || !hasToken || !gistId;

  if (!hasToken) {
    setCloudStatus("לא מחובר לענן. צור GitHub token עם הרשאת gist והדבק אותו כאן.", "idle");
  } else if (gistId) {
    setCloudStatus("מחובר לענן. שינויים חדשים יועלו אוטומטית אחרי סימון או עריכה.", "ok");
  } else {
    setCloudStatus("Token שמור. לחץ חיבור כדי לבדוק את GitHub וליצור גיבוי ראשון.", "idle");
  }
}

async function handleSaveGithubToken() {
  const token = els.githubToken.value.trim();
  if (!token && getGitHubToken()) {
    await initializeCloudConnection(getGitHubToken());
    return;
  }
  if (!token) {
    setCloudStatus("צריך להדביק token לפני החיבור.", "error");
    return;
  }
  localStorage.setItem(CLOUD_TOKEN_KEY, token);
  els.githubToken.value = "";
  setCloudStatus("בודק את החיבור מול GitHub...", "idle");
  updateCloudButtons();
  await initializeCloudConnection(token);
}

async function initializeCloudConnection(token) {
  if (cloudBusy) return;
  setCloudBusy(true);
  try {
    const profile = await githubRequest("/user", { method: "GET", token });
    const gist = await findCloudGist(token);
    if (gist) {
      localStorage.setItem(CLOUD_GIST_KEY, gist.id);
      setCloudStatus(`מחובר כ־${profile.login}. נמצא גיבוי קיים, אפשר לטעון או לשמור אליו.`, "ok");
    } else {
      setCloudStatus(`מחובר כ־${profile.login}. יוצר גיבוי פרטי ראשון...`, "idle");
      setCloudBusy(false);
      await uploadCloudData({ manual: true });
      updateCloudButtons();
      return;
    }
  } catch (error) {
    localStorage.removeItem(CLOUD_TOKEN_KEY);
    localStorage.removeItem(CLOUD_GIST_KEY);
    setCloudStatus(`החיבור נכשל: ${friendlyGitHubError(error.message)}`, "error");
  } finally {
    setCloudBusy(false);
    updateCloudButtons();
  }
}

async function findCloudGist(token) {
  const gists = await githubRequest("/gists?per_page=100", { method: "GET", token });
  return gists.find((gist) => Boolean(gist.files?.[CLOUD_FILE_NAME]));
}

function scheduleCloudUpload() {
  if (getGitHubToken()) {
    window.clearTimeout(cloudTimer);
    cloudTimer = window.setTimeout(() => uploadCloudData({ manual: false }), 900);
  }
  if (googleUser) {
    window.clearTimeout(googleTimer);
    googlePending = true;
    syncHint("ממתין לסנכרון");
    googleTimer = window.setTimeout(flushGoogle, 250);
    if (document.hidden) flushGoogle();
  }
}

async function uploadCloudData({ manual }) {
  const token = getGitHubToken();
  if (!token || cloudBusy) return;

  setCloudBusy(true);
  try {
    const payload = {
      app: "retzef",
      version: 4,
      updatedAt: new Date().toISOString(),
      habits,
      reading: readingData,
    wake: wakeData,
    };
    const content = JSON.stringify(payload, null, 2);
    let gistId = localStorage.getItem(CLOUD_GIST_KEY);

    if (!gistId) {
      const gist = await githubRequest("/gists", {
        method: "POST",
        token,
        body: {
          description: "Retzef habit tracker cloud data",
          public: false,
          files: {
            [CLOUD_FILE_NAME]: { content },
          },
        },
      });
      gistId = gist.id;
      localStorage.setItem(CLOUD_GIST_KEY, gistId);
    } else {
      await githubRequest(`/gists/${gistId}`, {
        method: "PATCH",
        token,
        body: {
          files: {
            [CLOUD_FILE_NAME]: { content },
          },
        },
      });
    }

    setCloudStatus(manual ? "נשמר לענן בהצלחה." : "סונכרן לענן.", "ok");
  } catch (error) {
    setCloudStatus(`שמירה לענן נכשלה: ${friendlyGitHubError(error.message)}`, "error");
  } finally {
    setCloudBusy(false);
    updateCloudButtons();
  }
}

async function downloadCloudData() {
  const token = getGitHubToken();
  const gistId = localStorage.getItem(CLOUD_GIST_KEY);
  if (!token || !gistId || cloudBusy) return;
  if (!window.confirm("טעינה מהענן תחליף את הנתונים במכשיר הזה. להמשיך?")) return;

  setCloudBusy(true);
  try {
    const gist = await githubRequest(`/gists/${gistId}`, { method: "GET", token });
    const file = gist.files?.[CLOUD_FILE_NAME];
    if (!file?.content) throw new Error("לא נמצא קובץ נתונים ב־Gist.");

    const payload = JSON.parse(file.content);
    if (!Array.isArray(payload.habits)) throw new Error("קובץ הענן לא תקין.");

    const normalizedHabits = normalizeHabits(payload.habits);
    const migrated = JSON.stringify(normalizedHabits) !== JSON.stringify(payload.habits);
    habits = normalizedHabits;
    applyReadingPayload(payload.reading);
  applyWakePayload(payload.wake);
    saveHabits();
    saveReadingData();
    render();
    if (migrated) {
      touchLocalData();
      scheduleCloudUpload();
    }
    setCloudStatus("הנתונים נטענו מהענן.", "ok");
  } catch (error) {
    setCloudStatus(`טעינה מהענן נכשלה: ${friendlyGitHubError(error.message)}`, "error");
  } finally {
    setCloudBusy(false);
    updateCloudButtons();
  }
}

async function githubRequest(path, options) {
  const response = await fetch(`https://api.github.com${path}`, {
    method: options.method,
    headers: {
      Authorization: `Bearer ${options.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let message = `GitHub החזיר שגיאה ${response.status}`;
    try {
      const error = await response.json();
      if (error.message) message = error.message;
    } catch {
      // Keep the generic HTTP message.
    }
    throw new Error(message);
  }

  return response.json();
}

function getGitHubToken() {
  return localStorage.getItem(CLOUD_TOKEN_KEY);
}

function setCloudBusy(value) {
  cloudBusy = value;
  updateCloudButtons();
}

function updateCloudButtons() {
  els.saveGithubToken.disabled = cloudBusy;
  els.uploadCloud.disabled = cloudBusy || !getGitHubToken();
  els.downloadCloud.disabled = cloudBusy || !getGitHubToken() || !localStorage.getItem(CLOUD_GIST_KEY);
}

function setCloudStatus(message, state) {
  els.cloudStatus.textContent = message;
  els.cloudStatus.dataset.state = state;
}

function friendlyGitHubError(message) {
  if (message.includes("Bad credentials")) return "ה־token לא תקין או בוטל.";
  if (message.includes("Requires authentication")) return "צריך token עם הרשאת gist.";
  if (message.includes("Resource not accessible")) return "ל־token אין הרשאת gist.";
  if (message.includes("API rate limit")) return "GitHub חסם זמנית בגלל יותר מדי בקשות.";
  return message;
}

function isHabitDue(habit, date) {
  return habit.days.includes(date.getDay()) && date >= getHabitStartDate(habit);
}

function getStreak(habit) {
  return getHabitStats(habit).currentStreak;
}

function getHabitStats(habit) {
  const records = habit.records ?? {};
  const currentStreak = getCurrentStreak(habit);
  const bestStreak = getBestStreak(habit);
  const last30Percent = getSuccessPercentForPeriod(habit, 30);
  const doneCount = Object.values(records).filter((record) => isDoneRecord(record)).length;
  const missedCount = Object.values(records).filter((record) => isMissedRecord(record)).length;
  const markedCount = doneCount + missedCount;
  const activeDays = new Set(Object.keys(records).filter((key) => getRecordStatus(habit, key) !== "none")).size;
  const eligibleHabitDays = getEligibleHabitDays(habit);
  const eligibleDays = eligibleHabitDays.length;
  const successPercent = markedCount ? Math.round((doneCount / markedCount) * 1000) / 10 : 0;

  return { currentStreak, bestStreak, last30Percent, successPercent, doneCount, missedCount, markedCount, activeDays, eligibleDays };
}

function getEligibleHabitDays(habit, period = null) {
  const today = startOfDay(new Date());
  const habitStart = getHabitStartDate(habit);
  const periodStart = period ? addDays(today, -(period - 1)) : habitStart;
  const firstDay = periodStart > habitStart ? periodStart : habitStart;
  const days = [];

  for (let cursor = firstDay; cursor <= today; cursor = addDays(cursor, 1)) {
    if (isHabitDue(habit, cursor)) days.push(cursor);
  }
  return days;
}

function getHabitStartDate(habit) {
  const created = startOfDay(new Date(habit.createdAt));
  const firstRecordKey = Object.keys(habit.records ?? {}).sort()[0];
  const firstRecord = firstRecordKey ? parseDateKey(firstRecordKey) : null;
  if (Number.isNaN(created.getTime())) return firstRecord ?? startOfDay(new Date());
  return firstRecord && firstRecord < created ? firstRecord : created;
}

function getSuccessPercentForPeriod(habit, period) {
  const today = startOfDay(new Date());
  const firstKey = dateKey(addDays(today, -(period - 1)));
  const lastKey = dateKey(today);
  const records = Object.entries(habit.records ?? {}).filter(([key, record]) =>
    key >= firstKey && key <= lastKey && (isDoneRecord(record) || isMissedRecord(record)),
  );
  if (!records.length) return 0;
  const done = records.filter(([, record]) => isDoneRecord(record)).length;
  return Math.round((done / records.length) * 1000) / 10;
}

function formatPercent(value) {
  return Number(value || 0).toFixed(1);
}

function getCurrentStreak(habit) {
  let streak = 0;
  let cursor = new Date();

  for (let checked = 0; checked < 370; checked += 1) {
    if (isHabitDue(habit, cursor)) {
      if (getRecordStatus(habit, dateKey(cursor)) !== "done") break;
      streak += 1;
    }
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function getBestStreak(habit) {
  const recordDates = Object.keys(habit.records ?? {}).sort();
  if (!recordDates.length) return 0;
  const firstDate = parseDateKey(recordDates[0]);
  const today = new Date();
  let best = 0;
  let current = 0;
  let cursor = firstDate;

  while (cursor <= today) {
    if (isHabitDue(habit, cursor)) {
      if (getRecordStatus(habit, dateKey(cursor)) === "done") {
        current += 1;
        best = Math.max(best, current);
      } else {
        current = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }

  return best;
}

function countRecords(habit, status) {
  return Object.values(habit.records ?? {}).filter((record) =>
    status === "done" ? isDoneRecord(record) : isMissedRecord(record),
  ).length;
}

function getScoreSummary(untilDate = new Date()) {
  const lastKey = dateKey(startOfDay(untilDate));
  let done = 0;
  let missed = 0;

  habits.forEach((habit) => {
    if (habit.countsTowardScore === false) return;
    Object.entries(habit.records ?? {}).forEach(([key, record]) => {
      if (key > lastKey) return;
      if (isDoneRecord(record)) done += 1;
      if (!habit.isBonus && isMissedRecord(record)) missed += 1;
    });
  });

  return { done, missed, score: done - missed * 5 };
}

function getRecordStatus(habit, key) {
  const record = habit.records?.[key];
  if (isDoneRecord(record)) return "done";
  if (isMissedRecord(record)) return "missed";
  return "none";
}

function isDoneRecord(record) {
  return record === true || record === "done";
}

function isMissedRecord(record) {
  return record === false || record === "missed" || record === "x";
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function getTrackerStartDate() {
  const dates = habits.flatMap((habit) => [
    habit.createdAt ? startOfDay(new Date(habit.createdAt)) : null,
    ...Object.keys(habit.records ?? {}).map(parseDateKey),
  ]);
  const validDates = dates.filter((date) => date instanceof Date && !Number.isNaN(date.getTime()));
  if (!validDates.length) return startOfDay(new Date());
  return startOfDay(new Date(Math.min(...validDates.map((date) => date.getTime()))));
}

function clampDateToTrackerRange(date) {
  const nextDate = startOfDay(date);
  const firstDate = getTrackerStartDate();
  const today = startOfDay(new Date());
  if (nextDate < firstDate) return firstDate;
  if (nextDate > today) return today;
  return nextDate;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDate(first, second) {
  return dateKey(first) === dateKey(second);
}

function isFutureDate(date) {
  return startOfDay(date) > startOfDay(new Date());
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function calendarDayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

function formatFullDate(date) {
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatMonthYear(date) {
  return new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(date);
}

function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    if (hadController) {
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }

    navigator.serviceWorker
      .register("sw.js?v=40")
      .then((registration) => registration.update())
      .catch(() => {});
  }
}

start();
