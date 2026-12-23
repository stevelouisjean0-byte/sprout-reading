/**
 * A picture for each page of a story, in page order. Add `assets/pages/<story id>/1.jpg`, `2.jpg` and so on at 1536 × 1024,
 * then list them here. A page without its own picture shows the story's picture.
 *
 * Example: 'the-red-kite': [require('../assets/pages/the-red-kite/1.jpg'), require('../assets/pages/the-red-kite/2.jpg')]
 */
export const pagePictures: Record<string, readonly (number | undefined)[]> = {};
