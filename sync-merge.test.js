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
