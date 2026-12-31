/**
 * רצף — cloud merge.
 *
 * The cloud copy is a single document that holds every habit and every day, and
 * every client writes the whole document. A device (or an automation) that still
 * holds an older copy therefore used to replace newer check-ins: whoever wrote
 * last won the entire history. This module merges two payloads instead:
 *
 *   - habits are matched by id (falling back to name) and never dropped;
 *   - records are merged per date. When both sides carry a stamp in
 *     habit.recordStamps[date], the newer stamp wins. When neither does, the
 *     records are unioned, so a check-in is never lost;
 *   - a deletion (a date missing from records) is only honoured when its stamp
 *     is the newer one, so unmarking a day still works and an older copy cannot
 *     resurrect the mark;
 *   - everything that is not per-date (name, note, archived, automation, ...)
 *     comes from the payload with the newer updatedAt.
 *
 * Pure functions, no Firebase and no DOM, so the merge can be unit tested.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.retzefMerge = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STAMPS_FIELD = "recordStamps";
  const SCREEN_TIME_SCORE_HABIT_ID = "screen-time-score-v1";
  const SCREEN_TIME_SCORE_HABIT_NAME = "זמן מסך";
  const SCREEN_TIME_SCORE_AUTOMATION_TYPE = "screen-time-previous-day";

  function toTime(value) {
    const time = Date.parse(value ?? "");
    return Number.isFinite(time) ? time : 0;
  }

  function hasValue(value) {
    return value !== undefined && value !== null;
  }

  function stampsOf(habit) {
    const stamps = habit && habit[STAMPS_FIELD];
    return stamps && typeof stamps === "object" ? stamps : {};
  }

  function habitKey(habit, index) {
    if (!habit || typeof habit !== "object") return `missing-${index}`;
    return String(habit.id || habit.name || `habit-${index}`);
  }

  /** Merge one habit's records and stamps. Returns { records, recordStamps }. */
  function mergeRecords(left, right) {
    const leftRecords = left && typeof left.records === "object" && left.records ? left.records : {};
    const rightRecords = right && typeof right.records === "object" && right.records ? right.records : {};
    const leftStamps = stampsOf(left);
    const rightStamps = stampsOf(right);

    const keys = new Set([
      ...Object.keys(leftRecords),
      ...Object.keys(rightRecords),
      ...Object.keys(leftStamps),
      ...Object.keys(rightStamps),
    ]);

    const records = {};
    const recordStamps = {};

    keys.forEach((key) => {
      const leftStamp = leftStamps[key];
      const rightStamp = rightStamps[key];
      const leftHas = hasValue(leftRecords[key]);
      const rightHas = hasValue(rightRecords[key]);

      let useRight;
      if (leftStamp && rightStamp) {
        useRight = toTime(rightStamp) >= toTime(leftStamp);
      } else if (leftStamp) {
        useRight = false;
      } else if (rightStamp) {
        useRight = true;
      } else if (leftHas && rightHas) {
        // No stamps on either side: a real check-in beats a plain miss.
        useRight = leftRecords[key] === "missed" && rightRecords[key] !== "missed";
      } else {
        useRight = rightHas;
      }

      if (useRight) {
        if (rightHas) records[key] = rightRecords[key];
        if (rightStamp) recordStamps[key] = rightStamp;
      } else {
        if (leftHas) records[key] = leftRecords[key];
        if (leftStamp) recordStamps[key] = leftStamp;
      }
    });

    return { records, recordStamps };
  }

  /** Merge two versions of the same habit. `preferRight` picks the non-record fields. */
  function mergeHabit(left, right, preferRight) {
    const base = preferRight ? right : left;
    const other = preferRight ? left : right;
    const merged = { ...(other || {}), ...(base || {}) };
    const { records, recordStamps } = mergeRecords(left, right);
    merged.records = records;
    merged.recordStamps = recordStamps;
    return merged;
  }

  function mergeHabits(leftHabits, rightHabits, preferRight) {
    const left = Array.isArray(leftHabits) ? leftHabits : [];
    const right = Array.isArray(rightHabits) ? rightHabits : [];
    const base = preferRight ? right : left;
    const other = preferRight ? left : right;

    const otherByKey = new Map();
    other.forEach((habit, index) => otherByKey.set(habitKey(habit, index), habit));
    const used = new Set();

    const merged = base.map((habit, index) => {
      const key = habitKey(habit, index);
      const counterpart = otherByKey.get(key);
      if (!counterpart) return { ...habit };
      used.add(key);
      return mergeHabit(counterpart, habit, preferRight);
    });

    other.forEach((habit, index) => {
      const key = habitKey(habit, index);
      if (used.has(key)) return;
      merged.push({ ...habit });
    });

    return merged;
  }

  function mergeWake(left, right, preferRight) {
    const leftLog = left && typeof left.log === "object" && left.log ? left.log : {};
    const rightLog = right && typeof right.log === "object" && right.log ? right.log : {};
    const log = {};
    const keys = new Set([...Object.keys(leftLog), ...Object.keys(rightLog)]);
    keys.forEach((key) => {
      const leftTime = toTime(leftLog[key]);
      const rightTime = toTime(rightLog[key]);
      if (!hasValue(leftLog[key])) log[key] = rightLog[key];
      else if (!hasValue(rightLog[key])) log[key] = leftLog[key];
      else if (preferRight) log[key] = rightTime >= leftTime ? rightLog[key] : leftLog[key];
      else log[key] = leftTime >= rightTime ? leftLog[key] : rightLog[key];
    });
    return { log };
  }

  /** Newest stamp wins per deleted habit id. */
  function mergeDeleted(left, right) {
    const merged = {};
    const leftMap = left && typeof left === "object" ? left : {};
    const rightMap = right && typeof right === "object" ? right : {};
    new Set([...Object.keys(leftMap), ...Object.keys(rightMap)]).forEach((id) => {
      merged[id] = toTime(rightMap[id]) >= toTime(leftMap[id]) ? rightMap[id] : leftMap[id];
    });
    return merged;
  }

  function mergeReading(left, right, preferRight) {
    const preferred = preferRight ? right : left;
    const other = preferRight ? left : right;
    if (Array.isArray(preferred?.books)) return preferred;
    if (Array.isArray(other?.books)) return other;
    return { startedAt: null, books: [] };
  }

  function normalizePayload(payload) {
    if (!payload || !Array.isArray(payload.habits)) return null;
    return {
      app: payload.app || "retzef",
      version: payload.version || 1,
      updatedAt: payload.updatedAt || new Date(0).toISOString(),
      habits: payload.habits,
      reading: payload.reading || { startedAt: null, books: [] },
      wake: payload.wake || { log: {} },
      deletedHabits: payload.deletedHabits && typeof payload.deletedHabits === "object" ? payload.deletedHabits : {},
    };
  }

  /**
   * Merge the cloud copy with a local copy. Either side may be missing.
   * The result carries the newer updatedAt so the caller can tell whether the
   * merge produced anything new.
   */
  function mergePayloads(current, incoming) {
    const left = normalizePayload(current);
    const right = normalizePayload(incoming);
    if (!left) return right;
    if (!right) return left;

    const preferRight = toTime(right.updatedAt) >= toTime(left.updatedAt);
    const updatedAt = preferRight ? right.updatedAt : left.updatedAt;
    const deletedHabits = mergeDeleted(left.deletedHabits, right.deletedHabits);
    const habits = mergeHabits(left.habits, right.habits, preferRight)
      .filter((habit) => !habit?.id || !deletedHabits[habit.id]);

    return {
      app: right.app || left.app || "retzef",
      version: Math.max(Number(left.version) || 1, Number(right.version) || 1),
      updatedAt,
      habits,
      reading: mergeReading(left.reading, right.reading, preferRight),
      wake: mergeWake(left.wake, right.wake, preferRight),
      deletedHabits,
    };
  }

  /** True when the two payloads hold the same habits, reading and wake data. */
  function payloadsMatch(left, right) {
    const a = normalizePayload(left);
    const b = normalizePayload(right);
    if (!a || !b) return a === b;
    return JSON.stringify({ habits: a.habits, reading: a.reading, wake: a.wake, deletedHabits: a.deletedHabits })
      === JSON.stringify({ habits: b.habits, reading: b.reading, wake: b.wake, deletedHabits: b.deletedHabits });
  }

  /** Record that a habit's date was changed now, so the change survives a merge. */
  function stampRecord(habit, key, when) {
    if (!habit || !key) return;
    if (!habit[STAMPS_FIELD] || typeof habit[STAMPS_FIELD] !== "object") habit[STAMPS_FIELD] = {};
    habit[STAMPS_FIELD][key] = when || new Date().toISOString();
  }

  function isDoneRecord(record) {
    return record === true || record === "done";
  }

  function uniqueSorted(values) {
    return Array.from(new Set(values)).sort();
  }

  /** The day a card started, used as the earliest day the sync may write. */
  function cardStartKey(createdAt, fallback) {
    const key = String(createdAt || "").slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(key) && key <= fallback ? key : fallback;
  }

  /** The note the visible screen-time card shows: the previous day's score. */
  function screenTimeNote(score) {
    if (score === null || score === undefined || score === "") return "";
    const value = Number(score);
    if (!Number.isFinite(value)) return "";
    return `ניקוד אתמול: \u2066${value}\u2069`;
  }

  /**
   * Apply the screen-time endpoint payload to the visible "זמן מסך" habit.
   *
   * A day is a ✓ when the endpoint lists it as successful, which now means the
   * day before met the target; a day this sync wrote earlier and no longer
   * lists is cleared. A day that was measured but did not meet the target gets
   * no mark at all (it is not an X: the app never invents a miss). Nothing past
   * today is ever written, and nothing before the day the previous-day rule
   * started or before the card itself started: the endpoint's older dates were
   * judged by a different rule and its whole history is never backfilled. The
   * note keeps showing the previous day's score.
   *
   * Pure: returns { habits, changed, habit } and never mutates the input.
   */
  function applyScreenTime(habits, payload, options) {
    const opts = options || {};
    const now = opts.now || new Date().toISOString();
    const today = String(opts.today || now.slice(0, 10));
    const list = Array.isArray(habits) ? habits : [];
    const data = payload || {};
    const isDayKey = (key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && key <= today;
    const measured = uniqueSorted((data.measuredDates || []).map(String).filter(isDayKey));

    const index = list.findIndex((habit) => habit && (
      habit.id === SCREEN_TIME_SCORE_HABIT_ID
      || habit.automation?.type === SCREEN_TIME_SCORE_AUTOMATION_TYPE
      || habit.name === SCREEN_TIME_SCORE_HABIT_NAME
    ));
    const existing = index >= 0 ? list[index] : null;
    // Only days that follow the previous-day rule may be written: earlier dates
    // in the payload were judged by the old "that day's own screen time" rule
    // and must not be turned into ✓ on a card that was never marked that way.
    const ruleFrom = isDayKey(String(data.previousDayRuleFrom || "")) ? String(data.previousDayRuleFrom) : today;
    const cardStart = existing ? cardStartKey(existing.createdAt, today) : today;
    const floor = cardStart > ruleFrom ? cardStart : ruleFrom;
    const success = uniqueSorted((data.successDates || []).map(String).filter((key) => isDayKey(key) && key >= floor));
    const successSet = new Set(success);
    const records = { ...(existing?.records || {}) };
    const recordStamps = { ...(existing?.[STAMPS_FIELD] || {}) };
    const previouslySynced = Array.isArray(existing?.automation?.syncedSuccessDates)
      ? existing.automation.syncedSuccessDates.map(String)
      : [];

    previouslySynced.forEach((key) => {
      if (successSet.has(key) || !isDoneRecord(records[key])) return;
      delete records[key];
      recordStamps[key] = now;
    });
    success.forEach((key) => {
      if (isDoneRecord(records[key])) return;
      records[key] = "done";
      recordStamps[key] = now;
    });

    const note = screenTimeNote(data.previousDayScore);
    const next = {
      ...(existing || {}),
      id: existing?.id || SCREEN_TIME_SCORE_HABIT_ID,
      name: existing?.name || SCREEN_TIME_SCORE_HABIT_NAME,
      time: existing?.time || "גמיש",
      note: note || existing?.note || "",
      days: existing?.days || [0, 1, 2, 3, 4, 5, 6],
      color: existing?.color || "#d7a528",
      trackingMode: "percentage",
      isBonus: false,
      countsTowardScore: true,
      records,
      [STAMPS_FIELD]: recordStamps,
      createdAt: existing?.createdAt || `${today}T00:00:00`,
      automation: {
        type: SCREEN_TIME_SCORE_AUTOMATION_TYPE,
        thresholdHours: Number(data.thresholdHours) || 3,
        sourceUpdatedAt: String(data.sourceUpdatedAt || ""),
        previousDayScore: Number.isFinite(Number(data.previousDayScore)) ? Number(data.previousDayScore) : null,
        syncedSuccessDates: success,
      },
    };

    const changed = !existing || JSON.stringify(next) !== JSON.stringify(existing);
    if (!changed) return { habits: list, changed: false, habit: existing };
    const merged = index >= 0
      ? list.map((habit, position) => (position === index ? next : habit))
      : [next, ...list];
    return { habits: merged, changed: true, habit: next };
  }

  return {
    mergePayloads,
    mergeHabits,
    mergeRecords,
    mergeWake,
    mergeDeleted,
    payloadsMatch,
    stampRecord,
    applyScreenTime,
    screenTimeNote,
    cardStartKey,
    SCREEN_TIME_SCORE_HABIT_ID,
    SCREEN_TIME_SCORE_HABIT_NAME,
    SCREEN_TIME_SCORE_AUTOMATION_TYPE,
    STAMPS_FIELD,
  };
});
