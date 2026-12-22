import assert from "node:assert/strict";
import { test } from "node:test";
import {
  alignReading,
  computeStreak,
  localDateKey,
  normalize,
  readingRecommendation,
  tokenize,
} from "../src/reading-engine.ts";

test("display tokens preserve punctuation; comparisons ignore case and accents", () => {
  assert.deepEqual(tokenize("  Let’s\n go,  Zoë!  "), ["Let’s", "go,", "Zoë!"]);
  assert.equal(normalize("“Zoë’s!”"), "zoes");
  assert.deepEqual(alignReading("Let’s go, Zoë!", "lets go zoe").matchedIndices, [0, 1, 2]);
});

test("empty or punctuation-only inputs never report completed reading", () => {
  for (const [expected, heard] of [["", ""], ["A cat", ""], ["", "cat"], ["...", "..."], ["A cat", "..."]]) {
    const result = alignReading(expected, heard);
    assert.equal(result.coverage, 0);
    assert.equal(result.nextIndex, 0);
    assert.deepEqual(result.matchedIndices, []);
  }
});

test("a partial transcript stays at the start of a page with repeated words", () => {
  const result = alignReading("The bird sees the tree and the pond.", "the bird");
  assert.deepEqual(result.matchedIndices, [0, 1]);
  assert.equal(result.nextIndex, 2);
  assert.equal(result.coverage, 2 / 8);
});

test("omissions do not shift all following matches", () => {
  const result = alignReading("The small cat sat on the mat.", "the cat sat on mat");
  assert.deepEqual(result.matchedIndices, [0, 2, 3, 4, 6]);
  assert.equal(result.coverage, 5 / 7);
});

test("extra recognized words are not credited as expected words", () => {
  const result = alignReading("We see a fox.", "we see a red dragon");
  assert.deepEqual(result.matchedIndices, [0, 1, 2]);
  assert.equal(result.heardWords, 5);
  assert.equal(result.coverage, 3 / 4);
  assert.equal(result.nextIndex, 3);
});

test("repetitions and self-corrections do not inflate the match count", () => {
  const result = alignReading("I can hop.", "I I can I can hop");
  assert.deepEqual(result.matchedIndices, [0, 1, 2]);
  assert.equal(result.heardWords, 6);
  assert.equal(result.coverage, 1);
  const correction = alignReading("The cat can hop.", "the dog cat can hop");
  assert.equal(correction.matchedIndices.length, 4);
  assert.equal(correction.heardWords, 5);
});

test("identical expected words are each credited at most once", () => {
  assert.deepEqual(alignReading("Go go go.", "go").matchedIndices, [0]);
  assert.deepEqual(alignReading("Go go go.", "go go").matchedIndices, [0, 1]);
  assert.deepEqual(alignReading("Go go go.", "go go go go").matchedIndices, [0, 1, 2]);
});

test("matching is exact after normalization, never a substring guess", () => {
  assert.deepEqual(alignReading("A cat ran.", "a caterpillar runs").matchedIndices, [0]);
});

test("punctuation-only display tokens keep subsequent indices correct", () => {
  const result = alignReading("Wait — we can go.", "wait we can go");
  assert.deepEqual(result.matchedIndices, [0, 2, 3, 4]);
  assert.equal(result.coverage, 1);
});

test("unexpectedly long pages stay bounded and do not claim full coverage", () => {
  const expected = Array.from({ length: 600 }, (_, i) => `word${i}`).join(" ");
  const result = alignReading(expected, expected);
  assert.equal(result.matchedIndices.length, 512);
  assert.equal(result.heardWords, 600);
  assert.equal(result.coverage, 512 / 600);
});

const at = (year: number, month: number, day: number, hour = 10) => new Date(year, month - 1, day, hour);
const session = (date: Date) => ({ completedAt: date.toISOString() });

test("date keys use local calendar components and reject invalid dates", () => {
  assert.equal(localDateKey(at(2026, 12, 13, 1)), "2026-12-13");
  assert.equal(localDateKey(new Date("invalid")), "");
});

test("a streak counts distinct days across a year boundary", () => {
  const now = at(2027, 1, 2, 14);
  const sessions = [session(at(2026, 12, 31)), session(at(2027, 1, 1)), session(at(2027, 1, 2)), session(at(2027, 1, 2, 11))];
  assert.equal(computeStreak(sessions, now), 3);
});

test("a yesterday streak remains active today and stops at a gap", () => {
  const now = at(2026, 12, 13, 14);
  assert.equal(computeStreak([session(at(2026, 12, 11)), session(at(2026, 12, 12))], now), 2);
  assert.equal(computeStreak([session(at(2026, 12, 10)), session(at(2026, 12, 12))], now), 1);
  assert.equal(computeStreak([session(at(2026, 12, 11))], now), 0);
});

test("future completions and invalid timestamps never create a streak", () => {
  const now = at(2026, 12, 13, 14);
  assert.equal(computeStreak([
    session(at(2026, 12, 13, 15)),
    session(at(2026, 12, 14)),
    { completedAt: "not a date" },
  ], now), 0);
  assert.equal(computeStreak([], new Date("invalid")), 0);
});

test("calendar arithmetic spans a spring DST boundary", () => {
  const now = at(2026, 3, 9, 14);
  assert.equal(computeStreak([session(at(2026, 3, 7)), session(at(2026, 3, 8)), session(at(2026, 3, 9))], now), 3);
});

const stories = [
  { id: "a", level: "Starting", title: "A" },
  { id: "b", level: "Starting", title: "B" },
  { id: "c", level: "Growing", title: "C" },
];

test("recommendations select unread stories in the chosen practice band", () => {
  assert.equal(readingRecommendation(stories, "Starting", [])?.id, "a");
  assert.equal(readingRecommendation(stories, "Starting", [{ storyId: "a" }])?.id, "b");
  assert.equal(readingRecommendation(stories, "Growing", [{ storyId: "a" }])?.id, "c");
});

test("rereading uses a stable balanced cycle independent of session order", () => {
  assert.equal(readingRecommendation(stories, "Starting", [{ storyId: "b" }, { storyId: "a" }])?.id, "a");
  assert.equal(readingRecommendation(stories, "Starting", [{ storyId: "a" }, { storyId: "b" }, { storyId: "a" }])?.id, "b");
});

test("recommendations handle empty catalogs and missing bands", () => {
  assert.equal(readingRecommendation([], "Starting", []), undefined);
  assert.equal(readingRecommendation(stories, "Unknown", [])?.id, "a");
});
