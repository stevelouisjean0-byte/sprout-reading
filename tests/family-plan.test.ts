import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { FAMILY_PLAN, PAYMENT_HELP, waysToPay, bothPrices, planKinds, freeCount, freeStories, isLocked, priceLine, purchaseNote, terms, trialLine, type Offer } from '../src/family-plan.ts';
import { recommendBook } from '../src/recommend.ts';
import type { Level, Story } from '../src/types';

const source = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const catalog: Story[] = ['stories.json', 'stories-starting.json', 'stories-growing.json', 'stories-stretching.json'].flatMap(file => JSON.parse(source('src/' + file)));
const library = new Set(catalog.map(story => story.id));
const levels: Level[] = ['Starting', 'Growing', 'Stretching'];
const free = new Set(Object.values(freeStories).flat());
const month: Offer = { price: '$6.99', unit: 'month', count: 1 };

test('twelve stories are free, four in each reading group', () => {
  assert.equal(freeCount, 12);
  for (const level of levels) {
    assert.equal(freeStories[level].length, 4);
    for (const id of freeStories[level]) assert.equal(catalog.find(story => story.id === id)?.level, level, id);
  }
});

test('a story waits only where the plan is sold and the App Store says it is not active', () => {
  for (const id of library) {
    assert.equal(isLocked({ selling: true, active: false }, id, library), !free.has(id), id);
    // An active plan, an App Store that has not answered, a browser and an Android device lock nothing.
    assert.equal(isLocked({ selling: true, active: true }, id, library), false);
    assert.equal(isLocked({ selling: true, active: undefined }, id, library), false);
    assert.equal(isLocked({ selling: false, active: false }, id, library), false);
    assert.equal(isLocked({ selling: false, active: undefined }, id, library), false);
    // A reader can always finish a story they started.
    assert.equal(isLocked({ selling: true, active: false }, id, library, id), false);
  }
  assert.equal(isLocked({ selling: true, active: false }, 'custom-1', library), false, 'a family story is never locked');
});

test('a reader without the plan is only offered open stories, in every group', () => {
  const open = catalog.filter(story => !isLocked({ selling: true, active: false }, story.id, library));
  for (const level of levels) for (let finished = 0; finished <= 4; finished++) {
    const done = freeStories[level].slice(0, finished).map((storyId, day) => ({ storyId, completedAt: `2026-12-0${day + 1}T12:00:00.000Z` }));
    const next = recommendBook(open, level, done, new Set(), undefined, false);
    assert.ok(next && free.has(next.story.id) && next.story.level === level);
    assert.equal(next.again, finished === 4);
    // Four stories are not the whole group, so the reason does not claim that they are.
    if (finished === 4) assert.match(next.reason, new RegExp(`^You have finished every open ${level} story\\.`));
  }
});

test('the price, length, renewal and way to cancel are stated, and all of it comes from the App Store', () => {
  assert.equal(priceLine(month), '$6.99 a month');
  assert.equal(priceLine({ price: '39,99 €', unit: 'year', count: 1 }), '39,99 € a year');
  assert.equal(priceLine({ price: '$18', unit: 'month', count: 3 }), '$18 every 3 months');
  assert.equal(trialLine(month), undefined);
  const trial: Offer = { ...month, freeUnit: 'week', freeCount: 1 };
  assert.equal(trialLine(trial), '1 week free');
  for (const text of [terms(month), terms(trial)]) for (const fact of ['Sprout Family', 'lasts 1 month at a time', '$6.99 a month is charged to your Apple Account', 'renews by itself until you cancel', 'at least 24 hours before', 'Subscriptions']) assert.ok(text.includes(fact), fact);
  assert.match(terms(month), /when you confirm/);
  assert.match(terms(trial), /starts with 1 week free\. After that, \$6\.99/);
  // A price written in the app would be wrong in another country, or after a change in App Store Connect.
  for (const file of ['App.tsx', ...readdirSync(new URL('../src/', import.meta.url)).filter(name => /\.tsx?$/.test(name)).map(name => 'src/' + name)]) assert.doesNotMatch(source(file), /[$€£]\s?\d+[.,]\d\d/, file);
});

test('the grown-up area names both prices, and one missing plan never hides the other', () => {
  const year: Offer = { price: '$49.99', unit: 'year', count: 1, freeUnit: 'day', freeCount: 7 };
  assert.equal(bothPrices({ monthly: month, yearly: year }), '$6.99 a month or $49.99 a year');
  assert.equal(bothPrices({ monthly: month }), '$6.99 a month');
  assert.equal(bothPrices({}), '');
  assert.match(terms(year), /lasts 1 year at a time\. It starts with 7 days free\. After that, \$49\.99 a year/);
});

test('buying and web links wait for the grown-up question, and only a finished purchase opens anything', () => {
  const page = source('src/FamilyPlanPage.tsx');
  assert.match(page, /ask\(\{ from: 'plan', action: 'Continue', go: \(\) => plan\.buy\(kind\) \}\)/);
  assert.equal(page.match(/plan\.buy/g)?.length, 1, 'there is no other way to buy');
  assert.match(page, /pass=\{\(\) => \{ setPassed\(true\); void go\(next\); \}\}/);
  assert.match(source('src/useFamilyPlan.ts'), /if \(result === 'bought'\) \{ setActive\(true\); setCurrent\(kind\)/);
  assert.equal(purchaseNote.cancelled, '');
  for (const note of Object.values(purchaseNote)) assert.doesNotMatch(note, /fail|wrong|error/i);
});

test('the plan is one question away from Today and the Library, and a child never meets a price there', () => {
  const app = source('App.tsx'), page = source('src/FamilyPlanPage.tsx');
  assert.equal(app.match(/\{planCard\}/g)?.length, 2, 'on Today and in the Library');
  assert.match(app, /family\.selling&&family\.active===false&&<PlanCard/);
  assert.match(app, /if\(chosen&&waits\(chosen\)\)\{setWanted\(chosen\);setPlanDoor\(true\);return;\}/);
  const card = page.slice(page.indexOf('export function PlanCard'), page.indexOf('export function PlanDoor'));
  assert.doesNotMatch(card, /price|offer|subscri|buy|trial|month/i);
  assert.match(card, /For grown-ups/);
  assert.doesNotMatch(card, /unlock|stories/i, 'the signpost offers nothing');
  // The page behind the door opens only from the right answer.
  const door = page.slice(page.indexOf('export function PlanDoor'), page.indexOf('function Point('));
  assert.equal(door.match(/setStep\('plan'\)/g)?.length, 1);
  assert.match(door, /<GrownUpQuestion [^>]*pass=\{\(\) => setStep\('plan'\)\}/);
  assert.match(door, /useState<[^>]*>\(story \? 'story' : 'question'\)/);
});

test('the ways to pay are named, and help with them is Apple’s own page', () => {
  for (const way of ['Credit or debit card', 'PayPal', 'Apple Pay', 'Apple gift card']) assert.ok((waysToPay as readonly string[]).includes(way), way);
  assert.match(PAYMENT_HELP, /^https:\/\/support\.apple\.com\//);
  assert.match(source('src/FamilyPlanPage.tsx'), /ask\(\{ from: 'plan', action: 'Open payment help', go: \(\) => openPage\(PAYMENT_HELP\) \}\)/);
});

test('the iPhone side answers every question the app asks, and nothing is sold anywhere else', () => {
  const store = source('src/store.ts'), swift = source('modules/sprout-store/apple/SproutStoreModule.swift');
  const asked = [...store.matchAll(/^  (\w+)\([^)]*\): Promise/gm)].map(match => match[1]);
  assert.deepEqual(asked, ['offer', 'active', 'buy', 'restore', 'manage']);
  assert.deepEqual([...swift.matchAll(/AsyncFunction\("(\w+)"\)/g)].map(match => match[1]), asked);
  assert.match(swift, /Name\("SproutStore"\)/); assert.match(swift, /Events\("change"\)/);
  assert.match(store, /Platform\.OS === 'ios' \? requireOptionalNativeModule<Store>\('SproutStore'\) : null/);
  for (const answer of [...swift.matchAll(/return "(\w+)"/g)].map(match => match[1]).filter(word => !['day', 'week', 'month', 'year'].includes(word))) assert.ok(answer in purchaseNote, answer);
  assert.doesNotMatch(swift, /URLSession|https?:/, 'the module talks to nobody but the App Store');
  for (const kind of planKinds) assert.equal(FAMILY_PLAN.ids[kind], `${JSON.parse(source('app.json')).expo.ios.bundleIdentifier}.family.${kind}`);
  // Git and EAS leave out every folder named ios, so this one must keep its name to reach a build.
  assert.equal(existsSync(new URL('../modules/sprout-store/ios', import.meta.url)), false);
  assert.deepEqual(JSON.parse(source('modules/sprout-store/expo-module.config.json')).platforms, ['apple']);
});
