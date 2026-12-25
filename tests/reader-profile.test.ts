import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { copyAppData, createDefaultData, grades, validateAppData } from '../src/data-schema.ts';
import { buildLearningPlan } from '../src/learning-plan.ts';
import { gradeLabel, NO_GRADE, profile, profileLine } from '../src/reader-profile.ts';
import { readingReport, reportHtml, reportText } from '../src/reading-report.ts';
import type { Reader, Story } from '../src/types.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const catalog: Story[] = ['stories.json', 'stories-starting.json', 'stories-growing.json', 'stories-stretching.json'].flatMap(file => JSON.parse(read('src/' + file)));
const reader = (patch: Partial<Reader> = {}): Reader => ({ ...createDefaultData().readers[0], name: 'Sunny', level: 'Growing', ...patch });

test('grade labels match the Florida labels already on stories', () => {
  const labels = grades.map(gradeLabel);
  assert.deepEqual(labels, ['Florida Kindergarten', 'Florida Grade 1', 'Florida Grade 2', 'Florida Grade 3', 'Florida Grade 4', 'Florida Grade 5']);
  const used = catalog.flatMap(story => story.gradeLevel ?? []);
  assert.ok(used.length > 0);
  for (const label of used) assert.ok(labels.includes(label), label);
});

test('a card shows both labels, and says so when no grade is set', () => {
  assert.deepEqual(profile(reader({ grade: '2' })), { grade: 'Florida Grade 2', level: 'Growing', spoken: 'Florida Grade 2. Growing reading group.' });
  assert.equal(profile(reader()).grade, NO_GRADE);
  assert.equal(profileLine(reader({ grade: 'K' })), 'Florida Kindergarten · Growing group');
  assert.equal(profileLine(reader()), 'Growing group');
});

test('a chosen grade is saved, reopened and cleared', () => {
  const data = createDefaultData();
  for (const grade of [...grades, undefined]) {
    data.readers[0].grade = grade;
    assert.ok(validateAppData(data));
    assert.equal(copyAppData(JSON.parse(JSON.stringify(data))).readers[0].grade, grade);
  }
});

test('the grade is never worked out, and it changes nothing a child reads', () => {
  const src = new URL('../src/', import.meta.url);
  const users = readdirSync(src).filter(file => /\.tsx?$/.test(file) && /reader\.grade\b|\bgrade\s*[,}:]/.test(readFileSync(new URL(file, src), 'utf8'))).sort();
  assert.deepEqual(users, ['ParentPanel.tsx', 'ReaderCards.tsx', 'book-labels.ts', 'data-schema.ts', 'reader-profile.ts', 'reading-report.ts']);
  assert.equal(read('src/ParentPanel.tsx').match(/<GradePicker reader=\{reader\} change=\{grade => updateReader\(\{ grade \}\)\}\/>/g)?.length, 1, 'only the picker sets it');
  assert.doesNotMatch(read('App.tsx'), /\.grade\b/);
  const story = catalog.filter(item => item.level === 'Growing');
  assert.deepEqual(buildLearningPlan(story, reader({ grade: '5' }).level, [], []), buildLearningPlan(story, reader({ grade: 'K' }).level, [], []));
});

test('a shared report says a grown-up chose the grade', () => {
  const who = reader({ grade: '2' }), report = readingReport(who, [], [], [], { start: '2026-12-20', end: '2026-12-23' });
  assert.ok(reportText(who, report).includes('Florida Grade 2 · Growing group, chosen by a grown-up'));
  assert.ok(reportHtml(who, report).includes('Florida Grade 2 · Growing group, chosen by a grown-up'));
  assert.ok(reportText(reader(), report).includes('\nGrowing group\n'));
});
