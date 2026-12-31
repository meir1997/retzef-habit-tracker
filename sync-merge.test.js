// Unit tests for sync-merge.js — run with: node sync-merge.test.js
const assert = require("node:assert/strict");
const merge = require("./sync-merge.js");

const { mergePayloads, payloadsMatch, stampRecord } = merge;

const HABITS = {
  screen: "screen-time-score-v1",
  laundry: "afc6501f-64ba-4a45-9423-db861b88c2c8",
  half: "recovered-half",
  sameDay: "same-day",
  phone: "phone-habit",
};

function habit(id, name, records, stamps) {
  return { id, name, records: { ...records }, recordStamps: { ...(stamps || {}) }, days: [0, 1, 2, 3, 4, 5, 6] };
}

function payload(updatedAt, habits, extra) {
  return {
    app: "retzef",
    version: 5,
    updatedAt,
    habits,
    reading: { startedAt: null, books: [] },
    wake: { log: {} },
    ...(extra || {}),
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

// The incident on 31 Dec 2026: the phone marked four habits at 06:38, an
// automation wrote a copy it had loaded earlier at 09:03 (newer, no marks).
test("a stale but newer copy cannot delete today's check-ins", () => {
  const phone = payload("2026-12-31T04:38:29.000Z", [
    habit(HABITS.laundry, "כביסה", { "2026-12-31": true }, { "2026-12-31": "2026-12-31T04:38:29.000Z" }),
    habit(HABITS.half, "חצי", { "2026-12-31": true }, { "2026-12-31": "2026-12-31T04:38:29.000Z" }),
    habit(HABITS.screen, "זמן מסך", { "2026-12-30": true }, {}),
  ]);
  const stale = payload("2026-12-31T07:03:04.000Z", [
    habit(HABITS.laundry, "כביסה", { "2026-12-30": true }, {}),
    habit(HABITS.half, "חצי", { "2026-12-30": true }, {}),
    habit(HABITS.screen, "זמן מסך", { "2026-12-30": true, "2026-12-31": true }, {}),
  ]);
  stale.habits[2].note = "ניקוד אתמול: 53";

  const merged = mergePayloads(stale, phone);
  const byId = Object.fromEntries(merged.habits.map((h) => [h.id, h]));
  assert.equal(byId[HABITS.laundry].records["2026-12-31"], true);
  assert.equal(byId[HABITS.half].records["2026-12-31"], true);
  assert.equal(byId[HABITS.laundry].records["2026-12-30"], true, "older days are unioned too");
  assert.equal(byId[HABITS.screen].records["2026-12-31"], true, "the automation's own mark survives");
  assert.equal(byId[HABITS.screen].note, "ניקוד אתמול: 53", "non-record fields follow the newer payload");
  assert.equal(merged.updatedAt, "2026-12-31T07:03:04.000Z");
});

test("merge is symmetric for records", () => {
  const a = payload("2026-12-31T04:00:00.000Z", [
    habit(HABITS.phone, "טלפון", { "2026-12-31": true }, { "2026-12-31": "2026-12-31T04:00:00.000Z" }),
  ]);
  const b = payload("2026-12-31T05:00:00.000Z", [habit(HABITS.phone, "טלפון", { "2026-12-30": true }, {})]);
  const ab = mergePayloads(a, b);
  const ba = mergePayloads(b, a);
  assert.deepEqual(ab.habits[0].records, ba.habits[0].records);
});

test("unmarking a day wins over an older copy that still has it", () => {
  const stale = payload("2026-12-31T06:38:29.000Z", [
    habit(HABITS.laundry, "כביסה", { "2026-12-31": true }, { "2026-12-31": "2026-12-31T06:38:29.000Z" }),
  ]);
  const cleared = payload("2026-12-31T10:00:00.000Z", [
    habit(HABITS.laundry, "כביסה", {}, { "2026-12-31": "2026-12-31T10:00:00.000Z" }),
  ]);
  const merged = mergePayloads(stale, cleared);
  assert.equal(merged.habits[0].records["2026-12-31"], undefined);
  assert.equal(merged.habits[0].recordStamps["2026-12-31"], "2026-12-31T10:00:00.000Z");
});

test("records without stamps are unioned, a check-in beats a miss", () => {
  const left = payload("2026-12-30T08:00:00.000Z", [
    habit(HABITS.half, "חצי", { "2026-12-29": true, "2026-12-28": "missed" }),
  ]);
  const right = payload("2026-12-30T09:00:00.000Z", [
    habit(HABITS.half, "חצי", { "2026-12-30": true, "2026-12-28": true }),
  ]);
  const merged = mergePayloads(left, right);
  assert.deepEqual(merged.habits[0].records, {
    "2026-12-29": true,
    "2026-12-28": true,
    "2026-12-30": true,
  });
});

test("habits that exist on one side are kept", () => {
  const left = payload("2026-12-30T08:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-29": true })]);
  const right = payload("2026-12-30T09:00:00.000Z", [habit(HABITS.phone, "טלפון", { "2026-12-30": true })]);
  const merged = mergePayloads(left, right);
  assert.deepEqual(merged.habits.map((h) => h.name).sort(), ["חצי", "טלפון"].sort());
});

test("the screen-time habit keeps its own automation from the newer copy", () => {
  const older = payload("2026-12-31T06:00:00.000Z", [{
    id: "screen-time-under-3-hours-v1",
    name: "שימוש בטלפון - פחות מ־3 שעות",
    isBonus: true,
    records: { "2026-12-30": "done", "2026-12-29": "done" },
    recordStamps: { "2026-12-30": "2026-12-31T06:00:00.000Z" },
    automation: { type: "screen-time-under-hours", syncedSuccessDates: ["2026-12-29", "2026-12-30"] },
  }]);
  const newer = payload("2026-12-31T09:14:35.000Z", [{
    id: "screen-time-under-3-hours-v1",
    name: "שימוש בטלפון - פחות מ־3 שעות",
    isBonus: true,
    records: { "2026-12-29": "done", "2026-12-30": "done", "2026-12-31": "done" },
    recordStamps: { "2026-12-31": "2026-12-31T09:14:35.000Z" },
    automation: { type: "screen-time-under-hours", syncedSuccessDates: ["2026-12-29", "2026-12-30", "2026-12-31"] },
  }]);
  const merged = mergePayloads(older, newer);
  assert.deepEqual(merged.habits[0].automation.syncedSuccessDates, ["2026-12-29", "2026-12-30", "2026-12-31"]);
  assert.equal(merged.habits[0].records["2026-12-31"], "done");
});

test("wake log is unioned, newest time wins per day", () => {
  const left = payload("2026-12-30T08:00:00.000Z", [], { wake: { log: { "2026-12-29": "2026-12-29T05:10:00.000Z", "2026-12-28": "2026-12-28T05:00:00.000Z" } } });
  const right = payload("2026-12-30T09:00:00.000Z", [], { wake: { log: { "2026-12-29": "2026-12-29T04:50:00.000Z", "2026-12-30": "2026-12-30T05:20:00.000Z" } } });
  const merged = mergePayloads(left, right);
  assert.deepEqual(merged.wake.log, {
    "2026-12-28": "2026-12-28T05:00:00.000Z",
    "2026-12-29": "2026-12-29T05:10:00.000Z",
    "2026-12-30": "2026-12-30T05:20:00.000Z",
  });
});

test("merging is idempotent and stable", () => {
  const a = payload("2026-12-31T04:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-31": true }, { "2026-12-31": "2026-12-31T04:00:00.000Z" })]);
  const b = payload("2026-12-31T05:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-30": true }, {})]);
  const once = mergePayloads(a, b);
  const twice = mergePayloads(once, b);
  assert.deepEqual(twice.habits, once.habits);
  assert.equal(payloadsMatch(once, twice), true);
});

test("payloadsMatch ignores updatedAt but sees record changes", () => {
  const a = payload("2026-12-31T04:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-31": true })]);
  const b = payload("2026-12-31T05:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-31": true })]);
  const c = payload("2026-12-31T05:00:00.000Z", [habit(HABITS.half, "חצי", {})]);
  assert.equal(payloadsMatch(a, b), true);
  assert.equal(payloadsMatch(a, c), false);
});

test("a deleted habit stays deleted instead of coming back from an old copy", () => {
  const stale = payload("2026-12-30T08:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-29": true })]);
  const afterDelete = payload("2026-12-30T09:00:00.000Z", [], { deletedHabits: { [HABITS.half]: "2026-12-30T09:00:00.000Z" } });
  const merged = mergePayloads(stale, afterDelete);
  assert.deepEqual(merged.habits, []);
  assert.equal(merged.deletedHabits[HABITS.half], "2026-12-30T09:00:00.000Z");
  assert.equal(payloadsMatch(merged, afterDelete), true);
});

test("missing side is tolerated", () => {
  const a = payload("2026-12-31T04:00:00.000Z", [habit(HABITS.half, "חצי", { "2026-12-31": true })]);
  assert.deepEqual(mergePayloads(null, a).habits, a.habits);
  assert.deepEqual(mergePayloads(a, null).habits, a.habits);
  assert.equal(mergePayloads(null, null), null);
});

test("stampRecord writes a comparable stamp", () => {
  const h = habit(HABITS.half, "חצי", {});
  stampRecord(h, "2026-12-31", "2026-12-31T09:00:00.000Z");
  assert.equal(h.recordStamps["2026-12-31"], "2026-12-31T09:00:00.000Z");
  stampRecord(h, "2026-12-30");
  assert.match(h.recordStamps["2026-12-30"], /^\d{4}-\d{2}-\d{2}T/);
});


// --- the automatic ✓ on the visible "זמן מסך" card -------------------------

const { applyScreenTime, screenTimeNote } = merge;

const TODAY = "2026-12-31";
const NOW = "2026-12-31T09:00:00.000Z";

function scoreCard(records, stamps, extra) {
  return {
    id: HABITS.screen,
    name: "זמן מסך",
    time: "גמיש",
    note: screenTimeNote(27),
    days: [0, 1, 2, 3, 4, 5, 6],
    trackingMode: "percentage",
    createdAt: "2026-12-27T00:00:00.000Z",
    records: { ...records },
    recordStamps: { ...(stamps || {}) },
    ...(extra || {}),
  };
}

function syncPayload(success, measured, score) {
  return {
    measuredDates: measured || success,
    successDates: success,
    previousDayScore: score === undefined ? 12 : score,
    previousDayRuleFrom: "2026-12-27",
    thresholdHours: 3,
    sourceUpdatedAt: NOW,
  };
}

test("a day whose previous day met the target gets a ✓ on the visible card", () => {
  const card = scoreCard({ "2026-12-29": true }, { "2026-12-29": "2026-12-29T20:00:00.000Z" });
  const result = applyScreenTime([card], syncPayload(["2026-12-29", "2026-12-30"]), { today: TODAY, now: NOW });
  assert.equal(result.changed, true);
  assert.equal(result.habit.records["2026-12-30"], "done");
  assert.equal(result.habit.recordStamps["2026-12-30"], NOW);
  assert.equal(result.habit.note, screenTimeNote(12));
  assert.equal(result.habit.isBonus, false);
  assert.equal(result.habit.countsTowardScore, true);
});

test("a day that was measured but missed the target gets no mark and no X", () => {
  const result = applyScreenTime([scoreCard({})], syncPayload([], ["2026-12-30"]), { today: TODAY, now: NOW });
  assert.equal(result.habit.records["2026-12-30"], undefined);
});

test("a day the sync wrote that is no longer successful is cleared, a manual mark stays", () => {
  const card = scoreCard(
    { "2026-12-27": true, "2026-12-29": "done" },
    { "2026-12-29": "2026-12-30T09:00:00.000Z" },
    { automation: { type: "screen-time-previous-day", syncedSuccessDates: ["2026-12-29"] } },
  );
  const result = applyScreenTime([card], syncPayload([], ["2026-12-27", "2026-12-29"]), { today: TODAY, now: NOW });
  assert.equal(result.habit.records["2026-12-29"], undefined);
  assert.equal(result.habit.recordStamps["2026-12-29"], NOW);
  assert.equal(result.habit.records["2026-12-27"], true);
});

test("nothing after today is ever written", () => {
  const result = applyScreenTime([scoreCard({})], syncPayload(["2027-01-01"]), { today: TODAY, now: NOW });
  assert.equal(result.habit.records["2027-01-01"], undefined);
});

test("without a score from the endpoint the old note is kept", () => {
  const card = scoreCard({});
  const result = applyScreenTime([card], syncPayload([], [], null), { today: TODAY, now: NOW });
  assert.equal(result.habit.note, screenTimeNote(27));
});

test("the archived bonus habit is left alone", () => {
  const bonus = {
    id: "screen-time-under-3-hours-v1",
    name: "שימוש בטלפון - פחות מ־3 שעות",
    archived: true,
    records: { "2026-12-30": "done" },
    automation: { type: "screen-time-under-hours", syncedSuccessDates: ["2026-12-30"] },
  };
  const result = applyScreenTime([bonus], syncPayload([], ["2026-12-30"]), { today: TODAY, now: NOW });
  assert.equal(result.habits.find((h) => h.id === "screen-time-under-3-hours-v1").records["2026-12-30"], "done");
  assert.equal(result.habits.length, 2);
});

test("the card is created on a device that has none, starting today", () => {
  const result = applyScreenTime([], syncPayload([TODAY]), { today: TODAY, now: NOW });
  assert.equal(result.habits.length, 1);
  assert.equal(result.habit.id, "screen-time-score-v1");
  assert.equal(result.habit.name, "זמן מסך");
  assert.equal(result.habit.records[TODAY], "done");
  assert.equal(result.habit.createdAt, `${TODAY}T00:00:00`);
});

test("running the sync twice does not write again", () => {
  const first = applyScreenTime([scoreCard({})], syncPayload(["2026-12-30"]), { today: TODAY, now: NOW });
  const second = applyScreenTime(first.habits, syncPayload(["2026-12-30"]), { today: TODAY, now: "2026-12-31T10:00:00.000Z" });
  assert.equal(second.changed, false);
  assert.deepEqual(second.habits, first.habits);
});

test("the automatic mark survives a stale copy that lacks it", () => {
  const card = scoreCard({ "2026-12-29": true }, { "2026-12-29": "2026-12-29T20:00:00.000Z" });
  const stale = payload("2026-12-31T05:00:00.000Z", [card]);
  const synced = applyScreenTime(stale.habits, syncPayload(["2026-12-30"]), { today: TODAY, now: NOW });
  const device = payload(NOW, synced.habits);
  const merged = mergePayloads(device, stale);
  assert.equal(merged.habits[0].records["2026-12-30"], "done");
});

test("dates judged by the old rule are never turned into ✓", () => {
  const card = scoreCard({ "2026-12-28": "missed" });
  const body = syncPayload(["2026-12-28", "2026-12-30"]);
  body.previousDayRuleFrom = "2026-12-30";
  const result = applyScreenTime([card], body, { today: TODAY, now: NOW });
  assert.equal(result.habit.records["2026-12-28"], "missed");
  assert.equal(result.habit.records["2026-12-30"], "done");
});

test("an endpoint without a rule start only writes today", () => {
  const card = scoreCard({});
  const body = syncPayload(["2026-12-29", "2026-12-30"]);
  delete body.previousDayRuleFrom;
  const result = applyScreenTime([card], body, { today: TODAY, now: NOW });
  assert.deepEqual(Object.keys(result.habit.records), []);
});

test("a day before the card was created is never filled in", () => {
  const card = scoreCard({});
  const result = applyScreenTime([card], syncPayload(["2026-08-19", "2026-12-30"]), { today: TODAY, now: NOW });
  assert.equal(result.habit.records["2026-08-19"], undefined);
  assert.equal(result.habit.records["2026-12-30"], "done");
});

test("a new card starts today and does not backfill the endpoint's history", () => {
  const result = applyScreenTime([], syncPayload(["2026-08-19", "2026-12-30", "2026-12-31"]), { today: TODAY, now: NOW });
  assert.deepEqual(Object.keys(result.habit.records), ["2026-12-31"]);
  assert.equal(result.habit.createdAt, `${TODAY}T00:00:00`);
});

test("a mark that is already there is left as it is, not rewritten", () => {
  const card = scoreCard({ "2026-12-29": true }, { "2026-12-29": "2026-12-29T20:00:00.000Z" });
  const result = applyScreenTime([card], syncPayload(["2026-12-29"]), { today: TODAY, now: NOW });
  assert.equal(result.habit.records["2026-12-29"], true);
  assert.equal(result.habit.recordStamps["2026-12-29"], "2026-12-29T20:00:00.000Z");
});

test("the note keeps the isolate marks around the score", () => {
  assert.equal(screenTimeNote(12), "ניקוד אתמול: \u206612\u2069");
  assert.equal(screenTimeNote(0), "ניקוד אתמול: \u20660\u2069");
  assert.equal(screenTimeNote(null), "");
  assert.equal(screenTimeNote(""), "");
});

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}`);
    console.log(error.message);
  }
}
console.log(`\n${tests.length - failed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
