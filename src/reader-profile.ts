import type { Grade, Reader } from './types';

/**
 * The labels on a reader's card. A grown-up chooses both. Sprout never works out a grade
 * or a level from what a child reads, and the grade changes no story, score or suggestion.
 */
export const gradeLabel = (grade: Grade) => grade === 'K' ? 'Florida Kindergarten' : 'Florida Grade ' + grade;
export const NO_GRADE = 'Grade not set';

export type Profile = { grade: string; level: string; spoken: string };
export function profile({ grade, level }: Pick<Reader, 'grade' | 'level'>): Profile {
  const label = grade ? gradeLabel(grade) : NO_GRADE;
  return { grade: label, level, spoken: `${label}. ${level} reading group.` };
}
/** One line for a heading, a printed page or a message. The grade is left out until someone sets it. */
export const profileLine = ({ grade, level }: Pick<Reader, 'grade' | 'level'>) => [...(grade ? [gradeLabel(grade)] : []), level + ' group'].join(' · ');
