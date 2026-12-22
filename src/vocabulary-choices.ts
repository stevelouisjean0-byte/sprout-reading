import type { Level } from './types';

// Each row contains distinct meanings a reader can reasonably contrast at one
// level. The same rows work when we reverse the question (definition → word).
// Keep synonyms, definitions that mention another answer and overlapping
// meanings in separate rows. Repeated headwords share a row across stories.
const groups: Record<Level, string[]> = {
  Starting: [
    'path bench box picnic library',
    'lamp cushion gate rack sketchbook',
    'rock nest tail button pocket',
    'lifts clings blocks pours casts',
    'break stripe center breeze player',
    'rip nectar beak shelf edge',
    'mend steer share roll droop',
    'tug pause shadow load rhythm',
    'smooth patient shallow bright nervous',
    'shade crunch root force bridge',
    'mitten crescent twigs flippers pollen',
    'seed idea balance thread kicks',
    'coat buzz needle mural huddle',
    'shoot purr surface binoculars bend',
    'feathers care young repair',
    'steady extra gentle round',
    'reflects agree spill',
  ],
  Growing: [
    'community landmark stages budget recipe',
    'shoots containers routes symbols droplets',
    'faded curved steady enclosed sturdy',
    'planted invited recorded softened preferred',
    'stream attic canopy rim walkway',
    'narrow shady faint hollow',
    'lantern ending larva patch cupboard',
    'roar details dusk invitation channel',
    'seedlings wildlife traces roles',
    'permission design cycle recording',
    'observation nectar load bark vendor',
    'chrysalis model envelope sieve anemone',
    'shelter organize compare',
    'observes glides wobbled measured revised suggested',
    'reply display evaporation skeleton quantity',
    'shade chart fossil signal',
    'announcement condensation prey total',
  ],
  Stretching: [
    'rehearsal migration habitat detail measurement',
    'scenery pollen pavement recording route',
    'signals generations polyps conditions accounts',
    'prop aisle canopy atmosphere draft',
    'observation permission destination revision',
    'investigate conserve tilt',
    'passengers reviewer algae caretaker',
    'bulky stationary adjustable seasonal',
    'translated guarded hesitated approved',
    'included repaired requested retired',
    'evidence barrier rhythm scale bleaching',
    'prototype detour display horizon',
    'interpretation access position mural',
    'qualified secondhand reflective',
    'observations gauges features explanations',
    'evaporation arranging rotation method nectar',
    'faint sheltered expectant',
    'revise interpret compare',
  ],
};

function indexGroups(rows: string[]) {
  const index = new Map<string, string[]>();
  for (const row of rows) {
    const words = row.split(' ');
    for (const word of words) index.set(word, words.filter(other => word !== other));
  }
  return index;
}

export const vocabularyChoices = {
  Starting: indexGroups(groups.Starting),
  Growing: indexGroups(groups.Growing),
  Stretching: indexGroups(groups.Stretching),
};
