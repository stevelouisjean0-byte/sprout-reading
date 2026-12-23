import type { Question } from './types';

/** The recorded line for a question and its choices. It must match the recording word for word. */
export const spokenQuestion = ({ question, options }: Question) =>
  [question, ...options.map((option, i) => `${String.fromCharCode(65 + i)}. ${option}`)].join(' ');
