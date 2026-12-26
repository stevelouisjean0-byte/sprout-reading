export type Level = 'Starting' | 'Growing' | 'Stretching';
export type Vocabulary = { word: string; definition: string; hint: string };
export type Question = { question: string; options: string[]; correctIndex: number; evidence: string; explanation: string };
export type Story = { id: string; title: string; subtitle: string; level: Level; category: string; readingMinutes: number; themeColor: string; paragraphs: string[]; vocabulary: Vocabulary[]; questions: Question[]; wordCount: number; region?: string; setting?: string; genre?: 'Fiction'|'Nonfiction'; gradeLevel?: string; benchmarks?: string[]; narrator?: string; fleschKincaid?: number };
export type ReadingComfort = { textSize?: number; speechRate?: number; theme?: 'paper'|'cream'|'night'; font?: 'book'|'simple'; letterSpacing?: number; lineSpacing?: number; sentenceFocus?: boolean };
/** The school grade a grown-up chose. Sprout never works it out from a child's reading. */
export type Grade = 'K'|'1'|'2'|'3'|'4'|'5';
export type Reader = { id: string; name: string; level: Level; goal: number; avatar: string; grade?: Grade; languages?: import("./languages").LanguageChoices; readWithMe?: boolean; practiceWords?: import("./practice-words").PracticeWord[]; sightSets?: import("./sight-sets").SightSet[]; stars?: import("./stars").Stars; paper?: import("./word-path").PaperNote[]; carry?: import("./carry-over").CarryNote[]; minutes?: 5|10|15|20; paperSteps?: number; path?: import("./word-path").Draft; quiet?: boolean; spanish?: boolean; groupShelf?: boolean; comfort?: ReadingComfort };
export type Session = { id: string; readerId: string; storyId: string; completedAt: string; seconds: number; correct: number; total: number; answers: number[]; usedListening: boolean; language?: import("./languages").LanguageCode };
/** sentence is the line the reader met the word in. own marks a word the reader chose that has no prepared meaning. */
export type SavedWord = Vocabulary & { readerId: string; storyId: string; mastered: boolean; sentence?: string; own?: boolean; language?: import("./languages").LanguageCode };
export type Bookmark = { readerId: string; storyId: string; page: number; sentence?: number; seconds?: number };
export type Settings = { textSize: number; voiceEnabled: boolean; speechRate: number } & ReadingComfort;
export type PracticeResult = { language?: import("./languages").LanguageCode; attempts?: {key:string;right:boolean}[]; id:string; readerId:string; activity:string; correct:number; total:number; completedAt:string };
export type ParentLock = {salt:string;hash:string};
export type Favorite = {readerId:string;storyId:string};
export type AppData = { schema: 1; activeReaderId: string; readers: Reader[]; sessions: Session[]; words: SavedWord[]; bookmarks: Bookmark[]; settings: Settings; practices?:PracticeResult[]; favorites?:Favorite[]; parentLock?:ParentLock; customStories?:Story[] };
