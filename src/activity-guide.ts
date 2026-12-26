/**
 * What each of the eighteen activities teaches, in English and in Spanish, with one next step for a grown-up.
 * The lines are written to stand alone, so each can be recorded later exactly as it reads.
 *
 * The Spanish lines wait for a fluent reviewer. Until SPANISH_REVIEWED is true no screen shows one, and a
 * screen in Spanish shows nothing in its place: an English line is never slipped in for a Spanish one.
 */
export type ActivityId = 'story' | 'questions' | 'alphabet' | 'counting' | 'sight' | 'builder' | 'blend' | 'tens' | 'patterns' | 'sums' | 'review'
  | 'phonics' | 'sentences' | 'vocabulary' | 'path' | 'aloud' | 'words' | 'paper';
export type GuideLanguage = 'en' | 'es';
type Two = Record<GuideLanguage, string>;
export type Activity = {
  title: Two;
  /** What the child is learning, said to the child. */
  learning: Two;
  /** What a grown-up can do next, away from the screen. */
  home: Two;
  /** The activity shows or plays a worked example before the first scored card. */
  example: boolean;
};

export const SPANISH_REVIEWED = false;

const row = (title: Two, learning: Two, home: Two, example = true): Activity => ({ title, learning, home, example });
export const activityGuide: Record<ActivityId, Activity> = {
  story: row({ en: 'Story pages', es: 'Páginas del cuento' },
    { en: 'You are learning to read a story and follow what happens.', es: 'Estás aprendiendo a leer un cuento y a seguir lo que pasa.' },
    { en: 'Ask your reader to tell you what happened first, next and last.', es: 'Pídale que le cuente qué pasó primero, después y al final.' }),
  questions: row({ en: 'Story questions', es: 'Preguntas del cuento' },
    { en: 'You are learning to find answers in the story.', es: 'Estás aprendiendo a encontrar respuestas en el cuento.' },
    { en: 'After a missed answer, look back in the story together and point to the words that show it.', es: 'Cuando una respuesta no sea la correcta, vuelvan juntos al cuento y señalen las palabras que la muestran.' }),
  alphabet: row({ en: 'ABCs', es: 'Abecedario' },
    { en: 'You are learning letter names, and big and little letters.', es: 'Estás aprendiendo los nombres de las letras, mayúsculas y minúsculas.' },
    { en: 'Point to letters on a box or a sign and name them together.', es: 'Señalen letras en una caja o en un letrero y nómbrenlas juntos.' }),
  counting: row({ en: 'Counting', es: 'Contar' },
    { en: 'You are learning to count things one by one.', es: 'Estás aprendiendo a contar cosas una por una.' },
    { en: 'Count real things together: steps, spoons, buttons.', es: 'Cuenten juntos cosas reales: escalones, cucharas, botones.' }),
  sight: row({ en: 'Sight words', es: 'Palabras frecuentes' },
    { en: 'You are learning words you see again and again.', es: 'Estás aprendiendo palabras que ves una y otra vez.' },
    { en: 'Find one of today’s words in a book or on a sign.', es: 'Busquen una de las palabras de hoy en un libro o en un letrero.' }),
  builder: row({ en: 'Vocabulary builder', es: 'Constructor de vocabulario' },
    { en: 'You are learning what new words mean.', es: 'Estás aprendiendo lo que significan palabras nuevas.' },
    { en: 'Use one new word in a sentence about your day.', es: 'Usen una palabra nueva en una oración sobre su día.' }),
  blend: row({ en: 'Little books', es: 'Libritos' },
    { en: 'You are learning the vowel sound in the middle of a word.', es: 'Estás aprendiendo el sonido de la vocal en medio de una palabra.' },
    { en: 'Say a short word slowly and ask for the middle sound.', es: 'Diga una palabra corta despacio y pregunte por el sonido del medio.' }),
  tens: row({ en: 'Count to 20', es: 'Contar hasta 20' },
    { en: 'You are learning to count to twenty.', es: 'Estás aprendiendo a contar hasta veinte.' },
    { en: 'Count to twenty together while you walk or wait.', es: 'Cuenten juntos hasta veinte mientras caminan o esperan.' }),
  patterns: row({ en: 'Number patterns', es: 'Patrones de números' },
    { en: 'You are learning to find the next number in a pattern.', es: 'Estás aprendiendo a encontrar el número que sigue en un patrón.' },
    { en: 'Count by twos or by fives together, and stop to ask what comes next.', es: 'Cuenten de dos en dos o de cinco en cinco, y pregunte qué número sigue.' }),
  sums: row({ en: 'Add to 10', es: 'Sumar hasta 10' },
    { en: 'You are learning to add two groups, up to ten.', es: 'Estás aprendiendo a sumar dos grupos, hasta diez.' },
    { en: 'Put two small groups of things together and count them all.', es: 'Junten dos grupos pequeños de cosas y cuéntenlas todas.' }),
  review: row({ en: 'My word quiz', es: 'Mi prueba de palabras' },
    { en: 'You are learning to use the words you saved.', es: 'Estás aprendiendo a usar las palabras que guardaste.' },
    { en: 'Ask your reader to teach you one saved word.', es: 'Pídale que le enseñe una de sus palabras guardadas.' }),
  phonics: row({ en: 'Word families', es: 'Familias de palabras' },
    { en: 'You are learning words that end with the same sounds.', es: 'Estás aprendiendo palabras que terminan con los mismos sonidos.' },
    { en: 'Think of two more words that end the same way.', es: 'Piensen en dos palabras más que terminen igual.' }),
  sentences: row({ en: 'Sentence studio', es: 'Taller de oraciones' },
    { en: 'You are learning to put words in order to make a sentence.', es: 'Estás aprendiendo a ordenar palabras para formar una oración.' },
    { en: 'Write three words on paper and build a sentence together.', es: 'Escriban tres palabras en papel y formen una oración juntos.' }),
  vocabulary: row({ en: 'Word detective', es: 'Detective de palabras' },
    { en: 'You are learning to use clues in a sentence to find what a word means.', es: 'Estás aprendiendo a usar pistas en una oración para saber qué significa una palabra.' },
    { en: 'At a new word, read the whole sentence again and work out its meaning together.', es: 'Ante una palabra nueva, lean otra vez toda la oración y descubran juntos su significado.' }),
  path: row({ en: 'Word lesson', es: 'Lección de palabras' },
    { en: 'You are learning to hear each sound, build the word and spell it.', es: 'Estás aprendiendo a escuchar cada sonido, formar la palabra y deletrearla.' },
    { en: 'Do the paper activity that follows the lesson.', es: 'Hagan la actividad en papel que sigue a la lección.' }),
  aloud: row({ en: 'Say sight words', es: 'Decir palabras frecuentes' },
    { en: 'You are learning to read sight words out loud.', es: 'Estás aprendiendo a leer palabras frecuentes en voz alta.' },
    { en: 'Read the five words together once more, in any order.', es: 'Lean juntos las cinco palabras una vez más, en cualquier orden.' }),
  words: row({ en: 'Words to visit again', es: 'Palabras para repasar' },
    { en: 'You are learning to read words from your stories again.', es: 'Estás aprendiendo a leer otra vez palabras de tus cuentos.' },
    { en: 'Pick one word from the list and read its line together.', es: 'Elijan una palabra de la lista y lean juntos su línea.' }),
  paper: row({ en: 'Paper activity', es: 'Actividad en papel' },
    { en: 'You are learning to write a word on paper and read it.', es: 'Estás aprendiendo a escribir una palabra en papel y a leerla.' },
    { en: 'Keep the paper. Read the word again tomorrow.', es: 'Guarden el papel. Lean la palabra otra vez mañana.' }),
};
export const activityIds = Object.keys(activityGuide) as ActivityId[];

/**
 * A worked example in words for the five activities that had none. Each uses numbers or words that no round asks,
 * so it shows the thinking without giving an answer away. Text only: none is recorded yet.
 */
export type Worked = { show: Two; why: Two };
export const workedExamples: Partial<Record<ActivityId, Worked>> = {
  questions: {
    show: { en: 'Story: Sam fed the cat.\nQuestion: Who fed the cat?\nAnswer: Sam.', es: 'Cuento: Sam le dio de comer al gato.\nPregunta: ¿Quién le dio de comer al gato?\nRespuesta: Sam.' },
    why: { en: 'The story tells you the answer. Look back at the page to find it.', es: 'El cuento te dice la respuesta. Vuelve a la página para encontrarla.' },
  },
  tens: {
    show: { en: 'A full frame is 10.', es: 'Un marco lleno son 10.' },
    why: { en: 'Start at 10. Then count the other seeds one by one.', es: 'Empieza en 10. Luego cuenta las otras semillas una por una.' },
  },
  patterns: {
    show: { en: '2   4   6   8', es: '2   4   6   8' },
    why: { en: 'Each number is 2 more than the one before. After 6 comes 8.', es: 'Cada número es 2 más que el anterior. Después del 6 viene el 8.' },
  },
  sums: {
    show: { en: '2 + 2 = 4', es: '2 + 2 = 4' },
    why: { en: 'Start at 2. Count on 2 more: 3, 4.', es: 'Empieza en 2. Cuenta 2 más: 3, 4.' },
  },
  review: {
    show: { en: 'The frog can ___.   jump', es: 'La rana puede ___.   saltar' },
    why: { en: 'Try each word in the blank. Jump makes sense, so jump fits.', es: 'Prueba cada palabra en el espacio. Saltar tiene sentido, así que saltar es la que va.' },
  },
};

/** May this language's lines be shown? English always. Spanish only after a fluent review. */
export const shown = (language: GuideLanguage) => language === 'en' || SPANISH_REVIEWED;
/** The line a screen may show, or nothing. It never answers in another language than the one asked for. */
export const learningLine = (id: ActivityId, language: GuideLanguage = 'en') => shown(language) ? activityGuide[id].learning[language] : undefined;
export const homeLine = (id: ActivityId, language: GuideLanguage = 'en') => shown(language) ? activityGuide[id].home[language] : undefined;
/** The worked example a screen may show, or nothing. Like the lines, it never answers in another language. */
export const exampleFor = (id: ActivityId, language: GuideLanguage = 'en') => {
  const example = workedExamples[id];
  return example && shown(language) ? { show: example.show[language], why: example.why[language] } : undefined;
};
