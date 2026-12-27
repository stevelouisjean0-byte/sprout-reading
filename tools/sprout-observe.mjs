// Offline observer tool. No student identifiers, speech, network or app state.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const activities = [
  "Story pages",
  "Story questions",
  "ABCs",
  "Counting",
  "Sight words",
  "Vocabulary builder",
  "Little books",
  "Count to 20",
  "Number patterns",
  "Add to 10",
  "My word quiz",
  "Word families",
  "Sentence studio",
  "Word detective",
  "Word lesson",
  "Say sight words",
  "Words to visit again",
  "Paper activity",
  "Echo Reading",
  "Repeated Reading"
];
const keys = ['en','es'].flatMap(lang => activities.map(name => lang + '/' + name));
const fields = ['independent','assisted','unfinished','blocked'];
function summarize(data) {
  if (!Array.isArray(data)) throw Error('Expected an array of aggregate counts');
  const seen = new Map();
  for (const row of data) {
    if (!row || !keys.includes(row.task) || seen.has(row.task) ||
        Object.keys(row).some(k => k !== 'task' && !fields.includes(k)) ||
        fields.some(k => !Number.isSafeInteger(row[k]) || row[k] < 0))
      throw Error('Invalid or duplicate task, unexpected field or missing count');
    seen.set(row.task,row);
  }
  return keys.map(task => {
    const row = seen.get(task);
    const starts = row ? fields.reduce((s,k)=>s+row[k],0) : 0;
    if (!Number.isSafeInteger(starts)) throw Error('Invalid total');
    const rate = starts ? row.independent / starts : null;
    const status = !starts ? 'Unobserved' : row.blocked ? 'Investigate blocker'
      : rate < 0.95 ? 'Below target' : 'At target in sample';
    return {task, starts, independent:row?.independent ?? 0, rate, status};
  });
}
const blank = keys.map(task=>({task, independent:0, assisted:0, unfinished:0, blocked:0}));
const arg = process.argv[2];
if (arg === '--template') console.log(JSON.stringify(blank,null,2));
else if (arg === '--test') {
  assert.equal(new Set(keys).size,40);
  const row = {...blank[0], independent:19, assisted:1};
  const result = summarize([row]);
  assert.equal(result[0].rate,0.95);
  assert.equal(result[0].status,'At target in sample');
  assert.equal(result[20].rate,null);
  assert.equal(summarize([{...row,unfinished:1}])[0].status,'Below target');
  assert.equal(summarize([{...row,assisted:0,blocked:1}])[0].status,'Investigate blocker');
  for (const bad of [[row,row],[{...row,assisted:-1}],[{...row,extra:0}],[{}],[{...row,task:'fr/ABCs'}]])
    assert.throws(()=>summarize(bad));
  console.log('Observer checks passed (synthetic counts only)');
} else if (arg) console.table(summarize(JSON.parse(readFileSync(arg,'utf8'))));
else throw Error('Use --template, --test or a local JSON file');
