import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { reminders, timeLeft, trialFacts, trialTimer, type PlanStatus } from '../src/trial.ts';

const HOUR = 3_600_000, DAY = 24 * HOUR, now = Date.UTC(2026, 11, 24, 15), read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const trial = (left: number, more: Partial<PlanStatus> = {}): PlanStatus => ({ on: left > 0, trial: true, renews: true, ends: now + left, ...more });

test('the time left counts days, then hours, and never says zero', () => {
  for (const [left, words] of [[7 * DAY, '7 days left'], [6.2 * DAY, '7 days left'], [DAY + 1, '2 days left'], [DAY, '24 hours left'], [5.5 * HOUR, '6 hours left'], [HOUR + 1, '2 hours left'], [HOUR, 'Less than 1 hour left'], [60_000, 'Less than 1 hour left'], [0, 'Ended']] as const)
    assert.equal(timeLeft(now + left, now), words, String(left / HOUR));
});

test('the timer is quiet at first, stands out in the last two days, and says when the trial is over', () => {
  assert.deepEqual(trialTimer(trial(5 * DAY), now), { text: 'Free trial: 5 days left', soon: false, ended: false });
  assert.deepEqual(trialTimer(trial(2 * DAY), now), { text: 'Free trial: 2 days left', soon: true, ended: false });
  assert.deepEqual(trialTimer(trial(-HOUR), now), { text: 'Free trial ended', soon: true, ended: true });
  assert.equal(trialTimer(trial(-31 * DAY), now), undefined);
  // A paid plan, or no plan at all, has no timer.
  assert.equal(trialTimer({ on: true, trial: false, ends: now + DAY }, now), undefined);
  assert.equal(trialTimer(undefined, now), undefined);
});

test('a grown-up reads the day it ends and what happens then, and Sprout never promises that nothing is charged', () => {
  const stays = trialFacts(trial(3 * DAY), '$6.99 a month', 12, now, 'en-US')!;
  assert.equal(stays.title, '3 days left in your free trial');
  assert.match(stays.text, /It ends on Sunday, December 27 at .*Apple then charges \$6\.99 a month.*cancel at least 24 hours before/);
  const stops = trialFacts(trial(3 * DAY, { renews: false }), '$6.99 a month', 12, now, 'en-US')!;
  assert.match(stops.text, /will not renew, so the stories in the plan lock then\. 12 stay free/);
  assert.doesNotMatch(stops.text, /nothing will be charged|charges/);
  assert.match(trialFacts(trial(-HOUR), undefined, 12, now)!.text, /12 stories are still free\. The others are locked/);
  assert.equal(trialFacts({ on: true, trial: false, ends: now }, undefined, 12, now), undefined);
});

test('two reminders come while there is still time to cancel, and none after a payment or an end', () => {
  const list = reminders(trial(7 * DAY), now, 'en-US');
  assert.deepEqual(list.map(item => (now + 7 * DAY - item.at) / DAY), [3, 2]);
  for (const item of list) { assert.ok(now + 7 * DAY - item.at > DAY); assert.match(item.body, /Thursday, December 31/); assert.doesNotMatch(item.title + item.body, /[$€£]\d/); }
  assert.equal(reminders(trial(2.5 * DAY), now).length, 1);
  assert.equal(reminders(trial(DAY), now).length, 0);
  assert.equal(reminders({ on: true, trial: false, ends: now + 20 * DAY }, now).length, 0);
  assert.equal(reminders(trial(-DAY), now).length, 0);
  assert.match(reminders(trial(7 * DAY, { renews: false }), now)[0].body, /stories in the plan lock/);
});

test('the stories lock by themselves when the plan is over, and reminders stay on this device', () => {
  const hook = read('src/useFamilyPlan.ts'), swift = read('modules/sprout-store/apple/SproutStoreModule.swift');
  assert.match(hook, /setTimeout\(\(\) => \{ void check\(\); \}, wait\)/);
  assert.match(hook, /about\?\.on && about\.trial\) void plan\(about, true\)/);
  assert.match(swift, /UNTimeIntervalNotificationTrigger/);
  assert.doesNotMatch(swift, /registerForRemoteNotifications/, 'nothing is sent from a server');
});
