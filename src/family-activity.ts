import type { LearningPlan } from './learning-plan';
import { normalize, tokenize } from './reading-engine.ts';
import type { Story } from './types';

function wordToFind(story: Story) {
  // The reader shows one paragraph per page. Family stories may have no word list.
  if (story.vocabulary.length) {
    for (const [index, page] of story.paragraphs.entries()) {
      const words = new Set(tokenize(page).map(normalize));
      const entry = story.vocabulary.find(item => words.has(normalize(item.word)));
      if (entry) return `Find “${entry.word}” on page ${index + 1}.`;
    }
  }
  return 'Let your reader pick a word on the first page.';
}

/** A short conversation for the planned story, independent of microphone use. */
export function familyActivity(story: Story, focus: LearningPlan['focus']) {
  if (focus === 'comprehension') {
    return {
      practice: 'Read the first page together. Take turns sharing one thing you noticed.',
      question: 'Can you show me the words that gave you that idea?',
    };
  }
  const target = wordToFind(story);
  if (focus === 'reading') {
    return {
      practice: `${target} Read that sentence aloud, then read it together.`,
      question: 'Which part would you like to read again?',
    };
  }
  if (focus === 'phonics') {
    return {
      practice: `${target} Point to the word and say it slowly together.`,
      question: 'Can we think of another word that starts with the same sound?',
    };
  }
  return {
    practice: `${target} Read the whole sentence together.`,
    question: 'How could we use that word in a sentence about our day?',
  };
}
