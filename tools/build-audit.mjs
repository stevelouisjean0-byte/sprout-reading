// Rebuilds the readable audit pages from docs/audit/audit-matrix.json, the one file to edit.
// Run from the project root: node tools/build-audit.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = new URL('../docs/audit/', import.meta.url);
export const load = () => JSON.parse(fs.readFileSync(new URL('audit-matrix.json', dir), 'utf8'));

const cell = (v) => String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
const tally = (rows) => rows.reduce((all, r) => ({ ...all, [r.status]: (all[r.status] ?? 0) + 1 }), {});
const tallyLine = (rows, statuses) => statuses.filter((s) => tally(rows)[s]).map((s) => `${tally(rows)[s]} ${s.toLowerCase()}`).join(', ');
const mean = (rows, key) => Math.round(rows.reduce((sum, r) => sum + r[key], 0) / rows.length * 10) / 10;
const short = { COMPLETE: 'C', PARTIAL: 'P', NONFUNCTIONAL: 'N', MISSING: 'M', 'NEEDS IMPROVEMENT': 'I', BLOCKED: 'B' };
const fields = [['Existing implementation', 'existing'], ['Evidence', 'evidence'], ['Affected files or services', 'files'], ['Gap', 'gap'],
  ['Planned change', 'planned'], ['Dependencies', 'dependencies'], ['Test case', 'test'], ['Acceptance result', 'acceptance']];
const detail = (r) => `### ${r.id}. ${r.feature}\n\n**${r.status}** · ${r.priority} · ${r.section}\n\n${fields.map(([label, key]) => `- **${label}:** ${r[key]}`).join('\n')}`;

export function render(m) {
  const { meta } = m;
  const head = `> Built from \`docs/audit/audit-matrix.json\` by \`tools/build-audit.mjs\`. Edit the JSON, not this page.\n> Audited ${meta.audited} at \`${meta.branch}\` \`${meta.commit}\`.`;
  const overview = [
    `# Sprout build audit`, head,
    `This audit measures the current build against two owner documents: the ${meta.handoff}, and the ${m.supplementTitle}. It records what exists. It does not certify the build.`,
    `## Summary`,
    `- Master handoff, 41 requirements: ${tallyLine(m.requirements, m.statuses)}.\n- Supplemental directive, 27 sections: ${tallyLine(m.supplement, m.statuses)}.\n- Language matrix, current scope (English and Spanish), 36 cells: ${tallyLine(m.cells.filter((c) => c.scope === 'current'), m.statuses)}. Neither passes the acceptance gate.\n- Eight more languages (144 cells) are deferred by the owner. Their registry entries, saved fields and gate are kept.\n- Quality scorecard: ${mean(m.scorecard, 'score')} of 10 today against a target of ${mean(m.scorecard, 'target')}.`,
    `The build is a stable reading-practice app for one device, in English, with no server. Most of what the two documents add (an AI tutor, ten languages, accounts, school dashboards) is new scope that waits on owner decisions.`,
    `## Baseline`,
    table(['Item', 'Recorded'], [['Repository', meta.repository], ['Branch', meta.branch], ['Commit', meta.commit], ['Version', meta.version], ['Node', meta.node]]),
    table(['Check', 'Result'], meta.checks),
    `**Not verified in this pass:**\n\n${meta.notVerified.map((x) => `- ${x}`).join('\n')}`,
    `## Preliminary scores`,
    `One rubric applies to every category. A score moves only when new evidence is recorded.`,
    table(['Score', 'Meaning'], m.rubric.map((r) => [r.score, r.meaning])),
    table(['Category', 'Score', 'Evidence', 'What holds it down'], m.categoryScores.map((r) => [r.category, r.score, r.evidence, r.limit])),
    `## Scorecard against the targets`,
    table(['Category', 'Target', 'Today', 'Built from'], [...m.scorecard.map((r) => [r.category, r.target, r.score, r.from]), ['**Combined**', mean(m.scorecard, 'target'), mean(m.scorecard, 'score'), 'Mean of the eight']]),
    `A high combined score never overrides a critical security, privacy, accessibility, instructional accuracy or student safety deficiency.`,
    `## Quality targets`,
    table(['Indicator', 'Target', 'Status today', 'How it is measured', 'Limitation and corrective action'], m.targets.map((r) => [r.indicator, r.target, r.status, r.method, r.action])),
    `## Decisions for the product owner`,
    table(['#', 'Decision', 'What it unlocks', 'Recommendation', 'Owner\'s decision, December 26'], m.decisions.map((r) => [r.n, r.decision, r.unlocks, r.recommendation, r.decided])),
    `## Development phases set by the owner`,
    table(['Phase', 'Objective', 'State'], m.ownerPhases.map((r) => [r.phase, r.objective, r.state])),
    `## Corrective action plan`,
    `Ordered by priority, then by dependency. All ten languages stay in scope.`,
    table(['Step', 'Work', 'Requirements', 'Needs', 'State', 'Acceptance criteria', 'Verification'], m.plan.map((r) => [`${r.priority} ${r.step}`, r.work, r.requirements, r.needs, r.state, r.acceptance, r.verification])),
    `## Corrective action reports`,
    ...m.phases.map((p) => `### ${p.phase} (${p.date})\n\n` + [['Existing functionality reviewed', 'reviewed'], ['Identified deficiencies', 'deficiencies'], ['Original quality assessment', 'originalAssessment'],
      ['Improvements implemented', 'implemented'], ['Components and files modified', 'filesModified'], ['Existing functionality preserved', 'preserved'], ['New features integrated', 'newFeatures'],
      ['Testing completed', 'testing'], ['Test results', 'results'], ['Remaining deficiencies', 'remaining'], ['Language verification status', 'languageStatus'],
      ['Updated quality assessment', 'updatedAssessment'], ['Accessibility results', 'accessibility'], ['Estimated operating expenses', 'operatingCost'],
      ['Remaining technical risks', 'risks'], ['Required product owner approvals', 'approvals']].filter(([, key]) => p[key]).map(([label, key]) => `- **${label}:** ${p[key]}`).join('\n')),
    `## Related pages`,
    `- [Requirements matrix](REQUIREMENTS-MATRIX.md): every master requirement and supplement section, with all twelve fields.\n- [Language matrix](LANGUAGE-MATRIX.md): ten languages by eighteen capabilities.\n- [Accessibility scan](ACCESSIBILITY-SCAN.md): the automated scan of December 26, 2026.\n- [Exercise checklist](EXERCISE-CHECKLIST.md): eighteen exercises against the owner's seven questions.`,
  ].join('\n\n') + '\n';

  const matrix = [
    `# Requirements matrix`, head,
    `Status key: ${m.statuses.join(', ')}. Each row carries the twelve fields the handoff names.`,
    `## Master handoff at a glance`,
    table(['ID', 'Requirement', 'Status', 'Priority'], m.requirements.map((r) => [r.id, r.feature, r.status, r.priority])),
    `## Supplemental directive at a glance`,
    table(['ID', 'Section', 'Status', 'Priority'], m.supplement.map((r) => [r.id, r.feature, r.status, r.priority])),
    `## Master handoff in full`, ...m.requirements.map(detail),
    `## Supplemental directive in full`, ...m.supplement.map(detail),
  ].join('\n\n') + '\n';

  const byLanguage = (code) => m.cells.filter((c) => c.language === code);
  const languages = [
    `# Language matrix`, head,
    `**Current scope: English and Spanish.** On December 26, 2026 the owner narrowed active work and acceptance to these two. The other eight required languages are deferred, not removed: their registry entries, saved fields and gate stay in place.`,
    `A language is offered to families only when it is in scope and every one of its eighteen cells is COMPLETE. \`tests/languages.test.ts\` enforces both.`,
    `Key: ${Object.entries(short).map(([k, v]) => `${v} = ${k}`).join(', ')}.`,
    table(['Capability', ...m.languages.map((l) => l.code)], m.capabilities.map((cap) => [cap.label, ...m.languages.map((l) => short[m.cells.find((c) => c.language === l.code && c.capability === cap.key).status])])),
    table(['Language', 'Scope', 'Complete', 'Partial', 'Missing', 'Passes the gate', 'Note'], m.languages.map((l) => { const t = tally(byLanguage(l.code)); return [l.name, l.scope === 'current' ? 'Current' : 'Deferred', t.COMPLETE ?? 0, t.PARTIAL ?? 0, t.MISSING ?? 0, t.COMPLETE === m.capabilities.length ? 'Yes' : 'No', l.note]; })),
    ...['en', 'es'].map((code) => `## ${m.languages.find((l) => l.code === code).name} in detail\n\n` + table(['Capability', 'Status', 'What exists', 'Gap'], byLanguage(code).map((c) => [c.feature.split(': ')[1], c.status, c.existing, c.gap]))),
    `## The eight deferred languages`,
    `Deferred by the owner on December 26, 2026. Every cell is MISSING. Each of the 144 rows is in \`audit-matrix.json\` with the same twelve fields. They share one finding: the repository holds no content, audio or speech setting for the language.`,
  ].join('\n\n') + '\n';

  return { 'BUILD-AUDIT.md': overview, 'REQUIREMENTS-MATRIX.md': matrix, 'LANGUAGE-MATRIX.md': languages };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(render(load()))) fs.writeFileSync(new URL(name, dir), text);
  console.log('Rebuilt docs/audit from audit-matrix.json');
}
