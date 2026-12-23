import type { SavedBook } from './offline-books';
import type { Story } from './types';

/** On a phone or tablet, every story, picture and recording is already inside the app. */
export const booksIncluded = true;
export const canDownload = () => false;
export async function savedBooks(_stories: Story[]): Promise<SavedBook[]> { return []; }
export async function saveBook(_story: Story): Promise<SavedBook[]> { return []; }
export async function removeBook(_id: string): Promise<SavedBook[]> { return []; }
export async function removeAllBooks(): Promise<void> {}
export async function keepAppCurrent(): Promise<void> {}
