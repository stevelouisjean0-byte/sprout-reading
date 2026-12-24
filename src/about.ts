/** Shown to grown-ups. A test keeps it equal to the version in app.json. */
export const APP_VERSION = '1.0.1';

export const pages = {
  privacy: { label: 'Privacy policy', url: 'https://sproutreadingai.com/privacy' },
  help: { label: 'Help and contact', url: 'https://sproutreadingai.com/support' },
} as const;
export type Page = keyof typeof pages;

/** A question most young readers cannot answer yet. It guards every link that leaves the app. */
export function grownUpQuestion(random: () => number = Math.random) {
  const pick = () => 6 + Math.min(3, Math.floor(random() * 4));
  const a = pick(), b = pick();
  return { text: `${a} × ${b}`, answer: a * b };
}
export const answers = (question: { answer: number }, typed: string) => /^\d{1,3}$/.test(typed.trim()) && Number(typed) === question.answer;
