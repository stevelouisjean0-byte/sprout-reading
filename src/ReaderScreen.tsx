import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Story, Settings, Session, Vocabulary, ReadingComfort } from './types';
import { helpWord, listeningAllowed, listeningMessage } from './listening-state';
import { normalize } from './reading-engine';
import { askForMicrophone, microphoneAccess, useOpeningLine, useReadingVoice, type MicrophoneAccess, type PlayOptions } from './useReadingVoice';
import { useKeepInView } from './useKeepInView';
import { readWithMe, storyNames, type Follow } from './read-with-me';
import { followStyle, TurnSwitch, type Turn } from './ReadWithMe';
import { afterLastPage, readingAction, echoHint, firstReading, readAgainLine, readerHint, readerMoment, readingLabel, REOPEN_MS, micHelp, type Way } from './reader-turn';
import type { Why } from './practice-words';
import { STORY_NARRATION } from './story-audio';
import { findRange, storyRange, type Clip } from './audio-plan';
import { benchmarksOf, gradeOf, shortGrade } from './book-labels';
import { recordedPrompt, recordedWord } from './spoken-library';
import { spokenQuestion } from './story-questions';
import { againLines, canTry, helpFor, noTries, tryAnswer } from './tries';
import { praise, guide, tryAgain as againLine, why as whyNot } from './coach';
import { HappyBuddy } from './Garden';
import { LearningGoal, ROOM_OPEN, WorkedExample } from './LearningGoal';
import { holdStyle, KeptWord, useHold, type Kept } from './WordBank';
import { Icon, StoryArt } from './Artwork';
import { pictureSize, readingSentences, readingStep, pagePosition, sentenceAt, readingClockRuns, currentWordIndex, storyScore } from './reading-flow';
import { C, F, R, Text, TrioBadge } from './ui';
import { useRoom } from './useRoom';
import { ReadingComfortSheet, readerFontFamily, readerPalette } from './ReadingComfortSheet';

type Props = {
  quiet?:boolean;
  daily?: { onTick: () => void; timeUp: () => boolean; onPaper: () => void };
  story: Story; readerId: string; settings: Settings; saveError: boolean; initialPage: number; initialSentence?: number; initialSeconds: number; paused: boolean;
  onExit: () => void; onBookmark: (page: number, seconds: number, sentence: number) => void; onFinish: (session: Session) => void;
  onWord: (word: Vocabulary, story: Story, curated: boolean, sentence?: string) => void;
  /** Press and hold keeps a printed word with its sentence. */
  onKeep: (token: string, sentence: string) => Kept | undefined; onUnkeep: (word: string) => void; onParent: () => void; onAskToListen: () => void; star?: React.ReactNode;
  onComfortChange: (patch: ReadingComfort) => void;
  /** Reading out loud is on for this reader, and this device listens by itself. onPracticeWords receives printed words from one page. */
  withMe?: boolean;
  /** This device can only recognize speech online, so listening waits for a grown-up. */
  online?: boolean; onPracticeWords: (page: number, words: { word: string; why: Why }[]) => void;
};

type Palette = ReturnType<typeof readerPalette>;
type ControlProps = {
  label?: string; accessibilityLabel?: string; icon?: string; trailingIcon?: string;
  onPress: () => void; disabled?: boolean; palette: Palette;
  variant?: 'primary' | 'secondary' | 'plain'; small?: boolean;
  style?: StyleProp<ViewStyle>; testID?: string;
};

function ReaderControl({ label, accessibilityLabel, icon, trailingIcon, onPress, disabled = false, palette, variant = 'plain', small = false, style, testID }: ControlProps) {
  const primary = variant === 'primary';
  const raised = variant !== 'plain';
  const color = primary ? palette.surface : palette.accent;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: raised ? 18 : 10, paddingVertical: 8, borderRadius: R.md,
      borderWidth: variant === 'secondary' ? 1.5 : 0, borderColor: palette.line, borderBottomWidth: raised ? 4 : 0, borderBottomColor: primary ? palette.lip : palette.line,
      backgroundColor: primary ? palette.accent : variant === 'secondary' ? palette.surface : 'transparent', transform: [{ translateY: pressed && raised ? 2 : 0 }], opacity: disabled ? .38 : pressed ? (raised ? .92 : .6) : 1 }, style]}>
    {icon && <Icon name={icon} size={small ? 19 : 21} color={color} weight={2.3}/>}
    {label && <Text style={{ fontFamily: F.display, fontSize: small ? 15 : 17, lineHeight: small ? 20 : 23, fontWeight: '600', textAlign: 'center', flexShrink: 1, color }}>{label}</Text>}
    {trailingIcon && <Icon name={trailingIcon} size={small ? 18 : 20} color={color} weight={2.3}/>}
  </Pressable>;
}

/** Readers who chose "I read" start every page themselves, until the app closes. For everyone else Sprout reads first. */
const readingAlone = new Set<string>();
/** Readers who have heard how a page works since the app opened. */
const shown = new Set<string>();

export function ReaderScreen({ quiet, daily, story, readerId, settings, saveError, initialPage, initialSentence = 0, initialSeconds, paused, onExit, onBookmark, onFinish, onWord, onKeep, onUnkeep, onParent, onAskToListen, onComfortChange, withMe = false, online = false, onPracticeWords, star }: Props) {
  // The room the app draws in: a phone with a notch is shorter than its window says.
  const { width, height, fontScale, tight, snug } = useRoom();
  const palette = readerPalette(settings.theme);
  const fontFamily = readerFontFamily(settings.font);
  const [page, setPage] = useState(Math.max(0, Math.min(story.paragraphs.length - 1, initialPage)));
  const [mode, setMode] = useState<'reading' | 'quiz' | 'result'>('reading');
  const [lookBack, setLookBack] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [tries, setTries] = useState(noTries<number>);
  const [lastTry, setLastTry] = useState(-1);
  const [seconds, setSeconds] = useState(Math.max(0, Math.min(86400, initialSeconds)));
  const [active, setActive] = useState(() => Platform.OS === 'web' && typeof document !== 'undefined' ? !document.hidden : AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const windowFocused = useRef(true);
  const [busy, setBusy] = useState(false);
  const [takingBreak, setTakingBreak] = useState(false);
  const [comfortOpen, setComfortOpen] = useState(false);
  const [sentenceIndex, setSentenceIndex] = useState(initialSentence);
  const showListening = listeningAllowed(Platform.OS);
  const recording = STORY_NARRATION[story.id];
  const together = withMe && showListening;
  const older = online && showListening && !together;
  // The device asks about the microphone once, before the first page starts.
  const [mic, setMic] = useState<MicrophoneAccess | 'asking'>(together ? 'asking' : 'none');
  useEffect(() => {
    if (!together) return;
    let here = true;
    void microphoneAccess().then(now => now === 'ask' ? askForMicrophone() : now).then(now => { if (here) setMic(now); });
    return () => { here = false; };
  }, [together]);
  const hears = together && mic !== 'blocked' && mic !== 'ask';
  const [alone, setAlone] = useState(() => readingAlone.has(readerId));
  // A family story has no recording, so the reader has every turn.
  const [chosenTurn, setTurn] = useState<Turn>(() => alone || !recording ? 'reader' : 'sprout');
  const readerTurn = hears && (chosenTurn === 'reader' || !recording);
  const canListen = older && settings.voiceEnabled;
  // Echo Reading shows one sentence at a time for this story, without changing the reader's saved comfort setting.
  const [echo, setEcho] = useState(false);
  const focus = !!settings.sentenceFocus || echo;
  // Repeated Reading: which reading of this story this is, in this sitting.
  const [pass, setPass] = useState(1);
  const voice = useReadingVoice(`${readerId}:${story.id}:${page}:${mode}:${questionIndex}:${focus ? sentenceIndex : 'page'}:${canListen}:${pass}`);
  const busyRef = useRef(false);
  const mounted = useRef(true);
  // True once the device has heard the reader, not only when the microphone was open.
  const usedListening = useRef(false);
  const saved = useRef(false);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const cluePage = mode==='quiz'?story.paragraphs.findIndex(p=>p.includes(story.questions[questionIndex].evidence)):-1;
  const pageText = (story.paragraphs[page] ?? '').trim();
  const pages = useMemo(() => story.paragraphs.map(readingSentences), [story.paragraphs]);
  const sentences = pages[page];
  const focusedIndex = Math.min(sentenceIndex, sentences.length - 1);
  const previous = readingStep(pages, page, focusedIndex, focus, -1);
  const nextStep = readingStep(pages, page, focusedIndex, focus, 1);
  const nextLabel = readingAction(nextStep, pass, !!(nextStep.endsPage && daily?.timeUp()));
  const readingText = focus ? sentences[focusedIndex] : pageText;
  const words = useMemo(() => [...readingText.matchAll(/\S+/gu)].map(word => ({ text: word[0], start: word.index ?? 0, end: (word.index ?? 0) + word[0].length })), [readingText]);
  const names = useMemo(() => storyNames(story.paragraphs), [story.paragraphs]);
  const [reading, setReading] = useState(0);
  const follow = useMemo(() => hears && mode === 'reading' ? readWithMe(readingText, names) : null,
    [hears, mode, story.id, page, focusedIndex, focus, readingText, names, reading]);
  const place = readerTurn ? follow?.view() : undefined;
  const listening = readerTurn && voice.status === 'listening';
  const [readingOn, setReadingOn] = useState(false);
  // The microphone opens by itself on every page. A reader who taps Stop keeps it closed until they start again.
  const [micWanted, setMicWanted] = useState(true);
  const [unrecorded, setUnrecorded] = useState(false);
  const [micOpened, setMicOpened] = useState(false);
  const moment = readerMoment({ view: place, status: voice.status, speaking: voice.speaking, on: readingOn, opened: micOpened, stopped: voice.feedback === 'stopped' });
  // The page looks the same from the start of the turn to its end, while words play and the microphone opens again.
  const live = readerTurn && moment !== 'done' && (readingOn || listening);
  const collect = React.useEffectEvent((read: Follow, from: number) => {
    const words = read.practice();
    if (words.length) onPracticeWords(from, words);
  });
  useEffect(() => { if (follow) return () => collect(follow, page); }, [follow]);
  const carryOn = React.useEffectEvent(() => {
    if (readerTurn && readingOn && follow && follow.view().at >= 0 && !suspended) void voice.start(readingText, follow);
  });
  /** The reader's turn, with the microphone open. It keeps their place unless Sprout has just read the page or it is finished. */
  const listenNow = (fromTheTop = false) => {
    setTurn('reader');
    setReadingOn(true);
    if (fromTheTop || !follow || follow.view().at < 0) setReading(count => count + 1);
    else void voice.start(readingText, follow);
  };
  useEffect(() => { setUnrecorded(false); setMicOpened(false); carryOn(); }, [follow]);
  useEffect(() => { if (listening) setMicOpened(true); }, [listening]);
  // After the last tapped word is played, listening picks up at the same place.
  const wasSpeaking = useRef(false);
  useEffect(() => {
    const again = wasSpeaking.current && !voice.speaking;
    wasSpeaking.current = voice.speaking;
    if (!again) return;
    const timer = setTimeout(() => carryOn(), REOPEN_MS);
    return () => clearTimeout(timer);
  }, [voice.speaking]);
  useEffect(() => { if (voice.feedback === 'stopped') setReadingOn(false); }, [voice.feedback]);
  // Leaving the app closes the microphone for good. A permission question does not.
  useEffect(() => { if (!active && voice.status !== 'requesting') setReadingOn(false); }, [active]);
  const [finger, setFinger] = useState<number | null>(null);
  useEffect(() => { setFinger(null); }, [story.id, page, focusedIndex, mode, focus]);
  useEffect(() => { if (voice.status === 'listening') setFinger(null); }, [voice.status]);
  const nextWord = words.findIndex((w, i) => i > (finger ?? -1) && !!normalize(w.text));
  const anySpeaking = voice.speaking;
  const readingAloud = voice.speaking && voice.spokenCharIndex !== null;
  const following = finger !== null && !!words[finger] && voice.status === 'idle';
  const cue = !anySpeaking && following ? finger : -1;
  const matched = new Set(voice.highlights);
  const feedback = readerTurn ? 'following' : canListen ? voice.feedback : 'off';
  const cannotHear = together && chosenTurn === 'reader' && !anySpeaking ? (mic === 'blocked' || mic === 'ask' ? 'access' as const : moment === 'stopped' ? voice.trouble : undefined) : undefined;
  const hint = cannotHear ? micHelp[cannotHear] : chosenTurn === 'reader' && !hears && !canListen && !anySpeaking ? 'Your turn. Tap a word for help.' : readerTurn ? (unrecorded ? 'That word has no recording yet. Try it together.' : echo ? echoHint(moment, place, nextLabel) : readerHint(moment, place)) : listeningMessage[feedback] || (voice.status === 'listening' ? 'Read at your own pace.' : readingAloud ? 'Tap a word to hear it from there.'
    : voice.speaking ? (echo ? echoHint('helping') : 'Listen, then give it a try.') : 'Tap a word for help. Hold it to save it.');
  const narratedWord = currentWordIndex(words, anySpeaking ? voice.spokenCharIndex : null);
  const correct = storyScore(story.questions, answers);
  const suspended = paused || comfortOpen || takingBreak || !active;
  const clockRunning = readingClockRuns(mode, { paused, comfortOpen, takingBreak, active, anySpeaking, busy, requesting: voice.status === 'requesting' });
  const progress = mode === 'reading' ? pagePosition(page, story.paragraphs.length, focusedIndex, sentences.length, focus) : 1;
  const compact = width < 600;
  const spread = width >= 980;
  const wideToolbar = width >= 920 && fontScale < 1.25;
  const showSpread = spread;
  const opening = page === 0 && (!focus || focusedIndex === 0);
  // A phone, or a tablet on its side: the questions and the finish page are drawn closer, so each state fits.
  const close = compact || snug;
  const quizSize = Math.max(18, Math.min(28, settings.textSize - 5));
  const quizLine = Math.round(quizSize * Math.min(1.85, settings.lineSpacing ?? 1.7));
  const gutter = compact ? 18 : 36;
  const contentWidth = Math.min(width - gutter * 2, 1040);
  // The whole story shares one picture size, chosen so every page still has room for its words. The first page
  // also carries the narrator and grade lines, and on a tablet the title, so they are counted with its words.
  // The narrator's name gives way on the shortest phone, and on any phone whose first page is five lines or more.
  // The grade and standards line stays.
  const firstLines = Math.ceil((pages[0] ?? []).join(' ').length * settings.textSize * .5 / Math.min(contentWidth, 680));
  const showNarrator = !!story.narrator && !(compact && !!gradeOf(story) && (tight || firstLines >= 5));
  const labels = (showNarrator ? 21 : 0) + (gradeOf(story) ? 20 : 0);
  const overFirstPage = (labels ? labels + 3 + (tight ? 6 : 12) : 0) + (compact ? 0 : 126);
  // A tablet has wider margins, and one line under the words that says how to hear the page again.
  const underWords = compact ? 0 : 75;
  const picture = spread ? { width: 340, height: Math.round(340 / 1.5) } : pages.map((lines, n) => pictureSize({ width: Math.min(contentWidth, 680), height,
    lines: (focus ? Math.max(...lines.map(line => line.length)) : lines.join(' ').length) * settings.textSize * .5 / Math.min(contentWidth, 680),
    lineHeight: settings.textSize * (settings.lineSpacing ?? 1.7), above: underWords + (n === 0 ? overFirstPage : 0) })).reduce((least, size) => size.height < least.height ? size : least);
  const question = story.questions[questionIndex];
  const help = helpFor(tries);
  const stageProgress = mode === 'quiz' ? (questionIndex + Number(tries.found)) / story.questions.length : progress;
  const inView = useKeepInView(scroll, `${page} ${focusedIndex} ${mode}`, readingAloud ? narratedWord : listening ? place?.at ?? -1 : -1, words[readingAloud ? narratedWord : place?.at ?? -1]?.start);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  // A story being read again is already finished, so it leaves no bookmark behind.
  useEffect(() => { if (mode === 'reading' && firstReading(pass)) onBookmark(page, seconds, focusedIndex); }, [page, focusedIndex, Math.floor(seconds / 5), mode, suspended]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [page, focusedIndex, mode, questionIndex, focus]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => setActive(state === 'active'));
    const visibility = () => setActive(!document.hidden);
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility);
    return () => { sub.remove(); if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility); };
  }, []);
  // The daily clock counts only new seconds. A bookmark can include earlier visits.
  const tick = React.useEffectEvent(() => {
    setSeconds(value => Math.min(86400, value + 1));
    daily?.onTick();
  });
  // Cancel synchronously when a sheet opens. A queued tick must not count
  // while the page is covered, including during the microphone permission UI.
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (!clockRunning || timer !== undefined) return;
      const id = setInterval(() => { if (timer === id) tick(); }, 1000);
      timer = id;
    };
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    // Android can stay active under the notification shade. Remember focus
    // across other pauses without interfering with microphone permission.
    const blur = Platform.OS === 'android' && AppState.addEventListener('blur', () => { windowFocused.current = false; stop(); });
    const focus = Platform.OS === 'android' && AppState.addEventListener('focus', () => { windowFocused.current = true; start(); });
    if (windowFocused.current) start();
    return () => {
      stop();
      if (blur) blur.remove();
      if (focus) focus.remove();
    };
  }, [clockRunning]);
  // The voice hook handles backgrounding. An iOS permission dialog alone
  // can make the app inactive while a child's first request is pending.
  useEffect(() => { if (paused || comfortOpen || takingBreak) { setReadingOn(false); void voice.stop(); } }, [paused, comfortOpen, takingBreak, voice.stop]);
  const heardReader = readerTurn ? !!place?.started : voice.highlights.length > 0;
  useEffect(() => { if (heardReader) usedListening.current = true; }, [heardReader]);

  // Every page and every question starts by itself, once. Sprout reads the page, then the microphone opens for the reader.
  const here = mode === 'quiz' ? 'question ' + questionIndex : mode === 'reading' ? `page ${page} ${focus ? focusedIndex : ''}` : '';
  const waiting = suspended || busy || mic === 'asking';
  const arrived = useRef('');
  const arrive = React.useEffectEvent(() => {
    if (mode === 'quiz') return void (recording && voice.playRecording(recordedPrompt(spokenQuestion(question)), settings.speechRate, { auto: true }));
    if (recording && !alone) { setTurn('sprout'); readFrom(0, true); }
    else if (hears && micWanted) listenNow();
  });
  useEffect(() => {
    if (!here || waiting || arrived.current === here) return;
    arrived.current = here;
    arrive();
  }, [here, waiting]);
  // Finishing is said out loud too, as the star appears.
  useOpeningLine(voice, 'finish' + pass, firstReading(pass) ? [praise.story, praise.star] : praise.story, settings.speechRate, mode === 'result' && !suspended);
  const [heard, setHeard] = useState(0);
  const handOver = React.useEffectEvent(() => {
    if (!hears || mode !== 'reading' || suspended) return;
    if (micWanted) listenNow(true); else setTurn('reader');
  });
  useEffect(() => { if (heard) handOver(); }, [heard]);

  const transition = async (action: () => void) => {
    if (busyRef.current || !mounted.current) return;
    busyRef.current = true; setBusy(true);
    try {
      await voice.stop();
      if (mounted.current) action();
    }
    finally { if (mounted.current) { busyRef.current = false; setBusy(false); } }
  };
  const move = (step: ReturnType<typeof readingStep>) => transition(() => {
    if (step.disabled) return;
    voice.reset();
    setReadingOn(false);
    if (step.endsPage && daily?.timeUp()) {
      // The next unread page, or the final page when the quiz still lies ahead.
      onBookmark(step.page, seconds, step.sentence);
      daily.onPaper();
      return;
    }
    if (step.quiz && afterLastPage(pass) === 'result') {
      // Read again: the questions were answered on the first reading, and those answers stay.
      setMode('result');
    } else if (step.quiz) {
      onBookmark(page, seconds, focusedIndex);
      setMode('quiz');
    } else {
      setPage(step.page);
      setSentenceIndex(step.sentence);
    }
  });
  const exit = () => transition(() => { voice.reset(); if (!saved.current) onBookmark(page, seconds, focusedIndex); onExit(); });
  const readAgain = () => transition(() => {
    voice.reset();
    setReadingOn(false);
    setFinger(null);
    setPass(count => count + 1);
    setPage(0);
    setSentenceIndex(0);
    setMode('reading');
  });
  const [kept, setKept] = useState<Kept>();
  const sentenceFor = (start: number) => focus ? readingText : sentenceAt(pageText, sentences, start);
  // Saving never stops the narration or the microphone.
  const hold = useHold(index => { if (!busy) setKept(onKeep(words[index].text, sentenceFor(words[index].start))); });
  const wordHelp = (token: string, start: number) => transition(() => {
    const word = normalize(token), sentence = sentenceFor(start);
    const found = story.vocabulary.find(value => normalize(value.word) === word);
    onWord(found ?? { word: token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), definition: 'Listen to the word, then try saying it in the sentence.', hint: sentence }, story, !!found, sentence);
  });
  /** The story counts as finished the moment its last question is answered, not at a later tap. */
  const finishStory = (firstTries: number[]) => {
    if (saved.current) return;
    saved.current = true;
    onFinish({ id: `lesson-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, readerId, storyId: story.id, completedAt: new Date().toISOString(), seconds,
      correct: storyScore(story.questions, firstTries), total: story.questions.length, answers: firstTries, usedListening: usedListening.current });
  };
  const clue = () => recording && findRange(recording, question.evidence, cluePage);
  const hearClue = () => play(clue());
  /** One spoken line for the moment, then the sentence from the story that shows it. */
  const say = (line: string | string[], after?: Clip) => void voice.playRecording([...recordedPrompt(line), ...(after ? [after] : [])], settings.speechRate, { auto: true });
  const chooseAnswer = (choice: number) => {
    const next = tryAnswer(tries, choice, question.correctIndex);
    if (busy || next === tries) return;
    setTries(next);
    if (!next.found) { setLastTry(choice); say(helpFor(next) === 'show' ? againLines.show : [againLine, whyNot.story], clue()); return; }
    say(againLines.found, clue());
    setLookBack(false);
    const firstTries = [...answers, next.first ?? choice];
    setAnswers(firstTries);
    if (questionIndex === story.questions.length - 1) finishStory(firstTries);
  };
  const nextQuestion = () => {
    if (!tries.found) return;
    return transition(() => {
      if (questionIndex === story.questions.length - 1) { setMode('result'); return; }
      setTries(noTries<number>()); setLookBack(false); setQuestionIndex(value => value + 1);
    });
  };
  const play = (clip?: Clip, options?: PlayOptions) => {
    if (suspended || busy || voice.status === 'requesting') return;
    void voice.playRecording(clip ? [clip] : [], settings.speechRate, options);
  };
  const readFrom = (char = 0, auto = false) => {
    setFinger(null);
    const first = focus ? sentences.slice(0, focusedIndex).reduce((n, line) => n + line.split(/\s+/u).length, 0) : 0;
    const clip = recording && storyRange(recording, page, readingText, first, char);
    const ended = () => setHeard(count => count + 1);
    // The first page says how it works: listen, then it is your turn, and what a red word means.
    if (clip && auto && hears && !shown.has(readerId)) {
      if (suspended || busy) return;
      shown.add(readerId);
      return void voice.playRecording([...recordedPrompt(guide.page), clip, ...recordedPrompt(guide.turn)], settings.speechRate, { auto, ended });
    }
    play(clip, { auto, ended });
  };
  const hearText = () => {
    if (voice.speaking) void voice.stop();
    else readFrom();
  };
  const changeTurn = (way: Way) => {
    if (busy || suspended) return;
    setFinger(null);
    if (way === 'echo') {
      // One sentence at a time from the top of the page. It opens by itself: Sprout reads, then the reader.
      readingAlone.delete(readerId);
      setAlone(false);
      setReadingOn(false);
      setTurn('sprout');
      voice.reset();
      setSentenceIndex(0);
      setEcho(true);
      return;
    }
    const turn: Turn = way;
    setAlone(turn === 'reader');
    if (echo) {
      // Leaving Echo: the page opens again by itself, with Sprout or with the reader.
      setEcho(false);
      voice.reset();
      setReadingOn(false);
      if (turn === 'sprout') readingAlone.delete(readerId); else { readingAlone.add(readerId); setMicWanted(true); }
      setTurn(turn);
      return;
    }
    if (turn === 'sprout') { readingAlone.delete(readerId); setReadingOn(false); setTurn('sprout'); readFrom(); return; }
    readingAlone.add(readerId);
    if (hears) { setMicWanted(true); listenNow(); return; }
    setTurn('reader');
    void voice.stop();
  };
  const readAloud = () => {
    if (suspended || busy || !follow) return;
    setFinger(null);
    setUnrecorded(false);
    if (live) { setMicWanted(false); setReadingOn(false); void voice.stop(); return; }
    setMicWanted(true);
    setReadingOn(true);
    // Reading a finished page again starts it from the top.
    if (follow.view().at < 0) setReading(count => count + 1);
    else void voice.start(readingText, follow);
  };
  /** Hear one word in place. Listening closes for the word and opens again after it. */
  const hearInPlace = (index: number) => {
    const clip = recordedWord(words[index].text, story.id);
    setUnrecorded(!clip);
    if (!clip) return;
    if (suspended || busy) return;
    follow?.helped(index);
    // Its timing marks belong to the whole page, so play only the sound. A tap also counts while the microphone is opening.
    void voice.playRecording([{ ...clip, cues: undefined }], settings.speechRate);
  };
  const tryAgain = () => { setMicOpened(false); void voice.stop().then(() => { if (mounted.current) listenNow(); }); };
  const listen = () => {
    if (!showListening || suspended || busy) return;
    if (!canListen) onAskToListen();
    else if (voice.status === 'listening') void voice.stop();
    else { setFinger(null); void voice.start(readingText); }
  };
  const hearWord = () => {
    const target = helpWord(readingText, voice.highlights);
    play(target ? recordedWord(target, story.id) : undefined);
  };
  const takeBreak = () => { setTakingBreak(true); void transition(() => onBookmark(page, seconds, focusedIndex)); };

  // Keep recovery within reach on long pages. With very large text or a
  // short landscape screen, the panel scrolls with the story instead.
  const stackHelp = width < 360 || fontScale > 1.3;
  const pinHint = (hears || feedback !== 'off') && height >= 600 && fontScale <= 1.3;
  // The word guide lives in the hint's own row, so starting it or stepping through it never adds a row to the page.
  const canGuide = nextWord >= 0 && !live && feedback !== 'unsure' && !anySpeaking && voice.status !== 'listening' && voice.status !== 'requesting';
  const readingHint = <>
    {following ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: palette.soft, borderRadius: R.md, paddingHorizontal: 6 }}>
      {cue >= 0 && <ReaderControl label="Help" accessibilityLabel={'Help with “' + words[cue].text + '”'} icon="volume" palette={palette} small disabled={busy}
        onPress={() => { play(recordedWord(words[cue].text, story.id)); }} style={{ flexGrow: 1, paddingHorizontal: 6 }}/>}
      {nextWord >= 0 && <ReaderControl label="Next word" trailingIcon="chevron-right" palette={palette} small disabled={busy} onPress={() => { void voice.stop(); setFinger(nextWord); }} style={{ flexGrow: 1, paddingHorizontal: 6 }}/>}
      <ReaderControl label="Stop guide" palette={palette} small disabled={busy} onPress={() => { void voice.stop(); setFinger(null); }} style={{ flexGrow: 1, paddingHorizontal: 6 }}/>
    </View> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.soft, borderRadius: R.md, paddingVertical: canGuide ? 3 : 9, paddingLeft: 12, paddingRight: canGuide ? 4 : 14, minHeight: 50 }}>
      <Icon name={readerTurn && live ? (moment === 'helping' ? 'volume' : 'mic') : voice.status === 'listening' ? 'mic' : anySpeaking ? 'volume' : 'book'} color={palette.accent} size={18} weight={2.3}/>
      <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 21, fontWeight: '700', color: palette.ink, flex: 1 }}>{hint}</Text>
      <Text accessibilityLabel={`${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds of reading practice`} style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 20, fontWeight: '800', color: palette.accent }}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</Text>
      {canGuide && <ReaderControl label="Guide me" icon="book" palette={palette} small disabled={busy} onPress={() => { void voice.stop(); setFinger(nextWord); }} style={{ minHeight: 44, paddingHorizontal: 8 }}/>}
    </View>}
    {feedback === 'unsure' && <View style={{ flexDirection: stackHelp ? 'column' : 'row', gap: 8 }}>
      {[
        { label: 'Try again', action: () => void voice.start(readingText) },
        { label: 'Hear the word', action: hearWord },
        { label: 'Keep going', action: () => void move(nextStep) },
      ].map(({ label, action }) => <ReaderControl key={label} label={label} variant="secondary"
        palette={palette} small disabled={busy || suspended} onPress={action}
        style={{ flex: stackHelp ? undefined : 1, paddingHorizontal: 8 }}/>)}
    </View>}
  </>;

  return <View style={{ flex: 1, backgroundColor: palette.canvas }}>
    <View style={{ backgroundColor: palette.surface, paddingHorizontal: compact ? 12 : 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 4 : 10, maxWidth: 1100, width: '100%', alignSelf: 'center', paddingVertical: compact ? 7 : 10 }}>
        <ReaderControl icon="chevron-left" accessibilityLabel={mode === 'result' ? 'Close results' : saveError ? 'Close story' : 'Save my place and close'} disabled={busy} palette={palette} onPress={() => void exit()} style={{ width: 44, minHeight: 44, paddingHorizontal: 0, borderRadius: 22, backgroundColor: palette.soft }}/>
        <View style={{ flex: 1, paddingHorizontal: 8, gap: 1 }}>
          <Text maxFontSizeMultiplier={1.5} style={{ fontFamily: F.display, fontSize: compact ? 17 : 18, lineHeight: compact ? 21 : 24, color: palette.ink }}>{story.title}</Text>
          <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 18, fontWeight: '700', color: palette.muted }}>{mode === 'reading' ? `${daily ? 'Story · ' : ''}Page ${page + 1} of ${story.paragraphs.length}${readingLabel(pass)}` : mode === 'quiz' ? `Story question ${questionIndex + 1} of ${story.questions.length}` : 'Story complete'}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Make reading comfortable" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => { setComfortOpen(true); void voice.stop(); }} style={({ pressed }) => ({ width: 52, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.soft, opacity: busy ? .35 : pressed ? .65 : 1 })}>
          <Text aria-hidden style={{ fontFamily: F.display, fontWeight: '600', fontSize: 21, lineHeight: 27, color: palette.accent }}>Aa</Text>
        </Pressable>
        <ReaderControl icon="parent" accessibilityLabel="Open parent area" palette={palette} onPress={onParent} style={{ width: 44, minHeight: 44, paddingHorizontal: 0 }}/>
      </View>
    </View>
    {saveError && <Text accessibilityRole="alert" style={{ backgroundColor: palette.notice, color: palette.noticeInk, fontWeight: '700', padding: 10, textAlign: 'center' }}>Progress may not save. Ask a grown-up for help.</Text>}
    <View accessibilityRole="progressbar" accessibilityLabel={mode === 'quiz' ? 'Story question progress' : 'Story page progress'} accessibilityValue={{ min: 0, max: 100, now: Math.round(stageProgress * 100), text: mode === 'reading' ? `Page ${page + 1} of ${story.paragraphs.length}` + (focus ? `, sentence ${focusedIndex + 1} of ${sentences.length}` : '') : mode === 'quiz' ? `${questionIndex + Number(tries.found)} of ${story.questions.length} questions answered` : 'Story complete' }} style={{ height: 6, backgroundColor: palette.line }}>
      <View style={{ height: 6, width: `${stageProgress * 100}%`, backgroundColor: palette.accent, borderTopRightRadius: 3, borderBottomRightRadius: 3 }}/>
    </View>

    <ScrollView ref={scroll} style={{ flex: 1 }} {...inView.scrollProps} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: gutter, paddingTop: tight ? 8 : compact ? 14 : 32, paddingBottom: tight ? 8 : compact ? 22 : 36 }}>
      <View ref={inView.body} onLayout={inView.onBody} style={{ width: '100%', maxWidth: 1040, alignSelf: 'center', flexGrow: 1 }}>
        {mode === 'reading' && <>
          {takingBreak ? <View style={{ flex: 1, minHeight: 340, justifyContent: 'center', alignItems: 'center', paddingVertical: 26, gap: 20 }}>
            <HappyBuddy still={quiet}><TrioBadge size={126}/></HappyBuddy>
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: compact ? 30 : 38, lineHeight: compact ? 38 : 47, color: palette.ink, textAlign: 'center' }}>A little pause is welcome.</Text>
            <Text style={{ fontFamily: F.ui, fontSize: 18, lineHeight: 28, color: palette.muted, textAlign: 'center', maxWidth: 430 }}>Take a breath, stretch, or come back when you’re ready.</Text>
            <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted, textAlign: 'center', maxWidth: 430 }}>The practice timer is paused.{showListening && ' Listening stays off until you choose it.'}</Text>
          </View> : <>
            {opening && (story.narrator || gradeOf(story)) ? (
              <View style={{ width: '100%', maxWidth: showSpread ? 1040 : 680, alignSelf: 'center', marginBottom: tight ? 6 : 12, gap: 3 }}>
                {/* On the shortest phone the grade and standards keep their line, and the picture keeps its size. */}
                {showNarrator && <Text style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '700', color: palette.accent }}>Narrated by {story.narrator}</Text>}
                {gradeOf(story) && <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, color: palette.muted }}>{shortGrade(gradeOf(story)!)} · {story.level} · {benchmarksOf(story).join(' · ')}</Text>}
              </View>
            ) : null}
            <View style={{ flexDirection: showSpread ? 'row' : 'column', gap: showSpread ? 48 : compact ? 12 : 18, width: '100%', maxWidth: showSpread ? 1040 : 680, alignSelf: 'center' }}>
              <View style={{ width: spread ? picture.width : '100%', gap: compact ? 10 : 18 }}>
                <View testID="page-picture" style={{ ...picture, alignSelf: 'center', borderRadius: R.lg, overflow: 'hidden', backgroundColor: story.themeColor }}>
                  <StoryArt id={story.id} page={page} {...picture}/>
                </View>
                {!compact && opening && <View style={{ gap: 10 }}>
                  <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 20, fontWeight: '800', letterSpacing: 1.1, color: palette.accent }}>{story.category.toUpperCase()}</Text>
                  <Text accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '600', fontSize: 36, lineHeight: 43, color: palette.ink }}>{story.title}</Text>
                  <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted }}>{story.subtitle}</Text>
                </View>}
              </View>
              <View style={{ flex: showSpread ? 1 : undefined, paddingTop: showSpread ? 8 : 0 }}>
                {focus && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '800', color: palette.accent, alignSelf: 'flex-start', backgroundColor: palette.soft, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 15, overflow: 'hidden', marginBottom: 12 }}>
                  Sentence {focusedIndex + 1} of {sentences.length}
                </Text>}
                <View ref={inView.passage}><Text onTextLayout={inView.onTextLayout} style={{ fontSize: settings.textSize, lineHeight: settings.textSize * (settings.lineSpacing ?? 1.7), color: palette.ink, fontFamily, letterSpacing: settings.letterSpacing ?? .2 }}>
                  {words.map((word, i) => {
                    if (!normalize(word.text)) return <Text key={i}>{word.text}{i === words.length - 1 ? '' : ' '}</Text>;
                    const narrated = i === narratedWord;
                    const recognized = !anySpeaking && matched.has(i);
                    const following = place && !narrated ? followStyle(i, place, live, palette) : undefined;
                    return <React.Fragment key={`${page}:${focusedIndex}:${i}`}><Text id={'word-' + i} accessibilityRole="button" accessibilityLabel={(readingAloud ? 'Read from ' : place ? 'Hear ' : 'Word help for ') + word.text} {...hold.props(i)} onPress={() => { if (busy || hold.justHeld()) return; if (place) hearInPlace(i); else if (readingAloud) readFrom(word.start); else void wordHelp(word.text, word.start); }}
                      style={{ ...holdStyle, textDecorationLine:cue===i?'underline':'none', textDecorationColor:palette.accent, backgroundColor: narrated ? palette.spoken : recognized ? palette.matched : 'transparent', color: narrated ? palette.spokenInk : recognized ? palette.matchText : palette.ink, ...following }}>{word.text}</Text>{i === words.length - 1 ? '' : ' '}</React.Fragment>;
                  })}
                </Text></View>
                <View style={{ marginTop: tight ? 8 : 22, gap: tight ? 8 : 12 }}>
                  {!pinHint && readingHint}
                  {/* On a phone the buttons under the page already say how to hear it again, so the page keeps the room. */}
                  {!canListen && chosenTurn === 'sprout' && !following && !anySpeaking && (!recording || !compact) && <Text style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 23, color: palette.muted }}>{!recording ? 'This is a family story. Try reading it together.' : hears ? `Tap I read to read out loud, or ${focus ? 'Hear sentence' : 'Read to me'} to listen.` : `Tap ${focus ? 'Hear sentence' : 'Read to me'} to hear it again.`}</Text>}
                </View>
              </View>
            </View>
          </>}
        </>}

        {mode === 'quiz' && <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          {/* On a phone the bar above already counts the questions, so the speaker sits beside the question. */}
          {!close && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 17 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 20, fontWeight: '800', letterSpacing: 1.1, color: palette.accent }}>LET’S THINK ABOUT IT</Text>
            {recording && <ReaderControl icon={voice.speaking ? "pause" : "volume"} accessibilityLabel={voice.speaking ? 'Stop audio' : 'Hear this question and choices'} palette={palette} onPress={() => voice.speaking ? void voice.stop() : void voice.speak(spokenQuestion(question), settings.speechRate)} style={{ paddingHorizontal: 0, width: 48, minHeight: 48, borderRadius: 24, backgroundColor: palette.soft }}/>}
          </View>}
          {/* Once an answer has been tried, the line, the helper and the example make room for the clue or the explanation. */}
          {questionIndex === 0 && help === 'ask' && <LearningGoal id="questions" color={palette.accent} min={compact ? ROOM_OPEN : 760} style={{ marginBottom: 12 }}/>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: help === 'ask' ? 0 : 14 }}>
            <Text accessibilityRole="header" style={{ flex: 1, fontFamily, fontSize: close ? Math.max(24, quizSize) : 32, lineHeight: close ? Math.max(32, quizSize * 1.3) : 42, letterSpacing: -.45, color: palette.ink }}>{question.question}</Text>
            {close && recording && <ReaderControl icon={voice.speaking ? "pause" : "volume"} accessibilityLabel={voice.speaking ? 'Stop audio' : 'Hear this question and choices'} palette={palette} onPress={() => voice.speaking ? void voice.stop() : void voice.speak(spokenQuestion(question), settings.speechRate)} style={{ paddingHorizontal: 0, width: 48, minHeight: 48, borderRadius: 24, backgroundColor: palette.soft }}/>}
          </View>
          {help === 'ask' && <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted, marginTop: 8, marginBottom: 16 }}>Choose the answer that fits the story.</Text>}
          {questionIndex === 0 && help === 'ask' && <WorkedExample id="questions" color={palette.accent} min={compact ? ROOM_OPEN : 760} style={{ marginBottom: 16 }}/>}
          {(help === 'clue' || help === 'show') && <View key={help} accessibilityLiveRegion="polite"
            onLayout={event => scroll.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - 12), animated: false })}
            style={{ marginBottom: close ? 12 : 15, gap: close ? 8 : 10, padding: close ? 14 : 16, borderRadius: R.lg, backgroundColor: palette.soft }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ flex: 1, fontFamily: F.display, fontSize: close ? 21 : 23, lineHeight: close ? 27 : 30, color: palette.ink }}>{againLines[help]}</Text>
              {close && recording && <ReaderControl icon="volume" accessibilityLabel="Hear this story clue" palette={palette} disabled={busy} onPress={() => hearClue()} style={{ paddingHorizontal: 0, width: 44, minHeight: 44, borderRadius: 22, backgroundColor: palette.surface }}/>}
            </View>
            {help === 'clue' && <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>“{(question.options[lastTry] ?? '').replace(/[.!?]+$/u, '')}” doesn’t fit this part of the story:</Text>}
            {help === 'show' && <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>{againLines.tap(question.options[question.correctIndex])}</Text>}
            <View style={{ borderLeftWidth: 4, borderColor: palette.accent, borderRadius: 2, paddingLeft: 16, gap: 4 }}>
              <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>“{question.evidence}”</Text>
              {!close && recording && <ReaderControl label="Hear this story clue" icon="volume" small palette={palette} disabled={busy} onPress={() => hearClue()} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}/>}
            </View>
          </View>}
          {cluePage>=0&&!tries.found&&<View style={{gap:12,marginBottom:15}}>
            <ReaderControl label={lookBack?'Hide story page':'Look back in the story'} small icon="book" palette={palette} variant="secondary" onPress={()=>{void voice.stop();setLookBack(!lookBack)}}/>
            {lookBack&&<View style={{backgroundColor:palette.soft,padding:16,borderRadius:R.md,gap:10}}>
              <Text style={{color:palette.accent,fontFamily:F.display,fontSize:17}}>Page {cluePage+1} · Which words are your clue?</Text>
              <Text style={{fontFamily,fontSize:quizSize,lineHeight:quizLine,color:palette.ink}}>{story.paragraphs[cluePage]}</Text>
              {recording && <ReaderControl small icon="volume" palette={palette} label="Hear this page again" onPress={()=>play(recording && storyRange(recording, cluePage, story.paragraphs[cluePage]))}/>}
            </View>}
          </View>}
          <View style={{ gap: tight ? 8 : 10 }}>
            {question.options.map((option, i) => {
              const right = question.correctIndex === i, tried = tries.missed.includes(i);
              // The answer stands out once it is found, or once a second try has shown it.
              const shown = right && (tries.found || help === 'show');
              const note = right && tries.found ? 'You found it' : shown ? 'Tap this one' : tried ? againLines.tried : '';
              const rests = !tries.found && !canTry(tries, i, question.correctIndex), off = tries.found || rests || busy;
              // On a phone a found answer stands alone over its explanation, so both fit with the way on.
              if (close && tries.found && !right) return null;
              return <Pressable key={i} accessibilityRole="radio" accessibilityLabel={option + (note && ', ' + note.toLowerCase())} aria-checked={right && tries.found} accessibilityState={{ checked: right && tries.found, disabled: off }} disabled={off} onPress={() => chooseAnswer(i)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: tight ? 56 : 64, paddingHorizontal: compact ? 14 : 20, paddingVertical: tight ? 8 : 12, borderRadius: 18, borderWidth: 2, borderBottomWidth: off ? 2 : 4, borderColor: shown ? palette.accent : palette.line, backgroundColor: shown || pressed ? palette.soft : tried || rests ? palette.canvas : palette.surface, transform: [{ translateY: pressed ? 2 : 0 }] })}>
                <View style={{ height: 36, width: 36, borderRadius: 18, backgroundColor: right && tries.found ? palette.accent : palette.soft, alignItems: 'center', justifyContent: 'center' }}>
                  {right && tries.found ? <Icon name="check" size={18} color={palette.surface} weight={3}/> : <Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: 16, lineHeight: 21, color: tried || rests ? palette.muted : palette.accent }}>{String.fromCharCode(65 + i)}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: tried || rests ? palette.muted : palette.ink }}>{option}</Text>
                  {!!note && <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '800', color: shown ? palette.accent : palette.muted }}>{note}</Text>}
                </View>
              </Pressable>;
            })}
          </View>
          {tries.found && <View accessibilityLiveRegion="polite"
            onLayout={event => scroll.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - 12), animated: false })}
            style={{ marginTop: close ? 12 : 18, gap: close ? 8 : 12, padding: close ? 14 : 18, borderRadius: R.lg, backgroundColor: palette.soft }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ flex: 1, fontFamily: F.display, fontSize: close ? 23 : 25, lineHeight: close ? 30 : 33, color: palette.ink }}>{againLines.found}</Text>
              {close && recording && <ReaderControl icon="volume" accessibilityLabel="Hear this story clue" palette={palette} disabled={busy} onPress={() => hearClue()} style={{ paddingHorizontal: 0, width: 44, minHeight: 44, borderRadius: 22, backgroundColor: palette.surface }}/>}
            </View>
            <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>{question.explanation}</Text>
            <View style={{ borderLeftWidth: 4, borderColor: palette.accent, borderRadius: 2, paddingLeft: close ? 14 : 18, marginTop: 3, gap: 6 }}>
              <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>“{question.evidence}”</Text>
              {!close && recording && <ReaderControl label="Hear this story clue" icon="volume" small palette={palette} disabled={busy} onPress={() => hearClue()} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}/>}
            </View>
          </View>}
        </View>}

        {mode === 'result' && <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', alignItems: 'center', paddingTop: close ? 0 : 8 }}>
          <TrioBadge size={tight ? 84 : close ? 104 : 150} tint={palette.soft}/>
          <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 20, fontWeight: '800', letterSpacing: 1.1, color: palette.accent, marginTop: close ? 8 : 18 }}>{!firstReading(pass) ? 'READ AGAIN' : quiet || daily ? 'STORY COMPLETE' : 'ONE STEP FOR YOUR GARDEN'}</Text>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '600', fontSize: close ? 30 : 42, lineHeight: close ? 37 : 51, color: palette.ink, textAlign: 'center', marginTop: close ? 2 : 6 }}>{praise.story}</Text>
          <Text style={{ fontFamily: F.ui, fontSize: close ? 16 : 17, lineHeight: close ? 23 : 26, textAlign: 'center', maxWidth: 460, color: palette.muted, marginTop: close ? 4 : 10 }}>{firstReading(pass) ? `You finished ${story.title} and found every answer.` : readAgainLine(story.title, pass)}</Text>
          {star && firstReading(pass) && <View style={{ marginTop: close ? 10 : 22 }}>{star}</View>}
          <View style={{ flexDirection: 'row', width: '100%', maxWidth: 440, gap: 12, marginTop: tight ? 8 : close ? 12 : 24 }}>
            <View style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: close ? 9 : 16, borderRadius: R.lg, backgroundColor: palette.soft }}><Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: close ? 28 : 32, lineHeight: close ? 34 : 39, color: palette.accent }}>1</Text><Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: palette.ink }}>Story finished</Text></View>
            <View style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: close ? 9 : 16, borderRadius: R.lg, backgroundColor: palette.soft }}><Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: close ? 28 : 32, lineHeight: close ? 34 : 39, color: palette.accent }}>{correct}/{story.questions.length}</Text><Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: palette.ink, textAlign: 'center' }}>Right on the first try</Text></View>
          </View>
          {/* On a phone the words sit side by side, so the whole finish page fits over its two buttons. */}
          {!close && <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, textAlign: 'center', color: palette.muted, marginTop: 20 }}>A little practice is something to be proud of.</Text>}
          {!daily && story.vocabulary.length > 0 && <View style={{ width: '100%', marginTop: tight ? 8 : close ? 14 : 32, gap: close ? 8 : 10 }}>
            <Text style={{ fontFamily: F.display, fontSize: close ? 20 : 23, lineHeight: close ? 26 : 30, color: palette.ink, marginBottom: close ? 0 : 4 }}>Words to take with you</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: close ? 'flex-start' : 'center', gap: close ? 8 : 10 }}>
              {story.vocabulary.map(word => <Pressable key={word.word} accessibilityRole="button" accessibilityLabel={`Hear and explore ${word.word}`} onPress={() => onWord(word, story, true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: close ? 8 : 12, minHeight: close ? 46 : 58, paddingVertical: close ? 8 : 12, paddingLeft: close ? 14 : 18, paddingRight: close ? 12 : 14, borderRadius: R.md, borderWidth: 1.5, borderColor: palette.line, backgroundColor: palette.surface, opacity: pressed ? .65 : 1 })}>
                <Text style={{ fontFamily: F.display, fontSize: close ? 19 : 21, lineHeight: close ? 25 : 28, color: palette.ink, }}>{word.word}</Text><Icon name="volume" size={close ? 18 : 20} color={palette.accent} weight={2.3}/>
              </Pressable>)}
            </View>
          </View>}
        </View>}
      </View>
    </ScrollView>

    <View style={{ backgroundColor: palette.surface, borderTopWidth: 1, borderColor: palette.line, paddingHorizontal: compact ? 12 : 28, paddingTop: tight ? 8 : 10, paddingBottom: tight ? 8 : 10 }}>
      <View style={{ width: '100%', maxWidth: 1040, alignSelf: 'center' }}>
        {mode === 'reading' && !takingBreak && kept && <KeptWord kept={kept} done={() => setKept(undefined)} undo={() => { onUnkeep(kept.word); setKept(undefined); }} ink={palette.ink} accent={palette.accent} background={palette.soft}/>}
        {mode === 'reading' && !takingBreak && pinHint && <View style={{ gap: 8, marginBottom: 10 }}>{readingHint}</View>}
        {!!voice.error && <Text accessibilityRole="alert" style={{ color: palette.noticeInk, backgroundColor: palette.notice, padding: 10, fontSize: 15, lineHeight: 21, marginBottom: 8 }}>{voice.error}</Text>}
        {mode === 'reading' && (takingBreak
          ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, fontWeight: '700', color: palette.muted, flex: 1 }}>{saveError ? 'Reading paused.' : 'Your place is saved.'}</Text>
            <ReaderControl label="Resume reading" icon="play" variant="primary" disabled={busy} palette={palette} onPress={() => setTakingBreak(false)}/>
          </View>
          : <View style={{ flexDirection: wideToolbar ? 'row' : 'column', alignItems: wideToolbar ? 'center' : 'stretch', gap: wideToolbar ? 22 : 8 }}>
            {!!recording && <View style={{ width: wideToolbar ? 280 : undefined }}><TurnSwitch turn={echo ? 'echo' : chosenTurn} echo listens={together && mic !== 'blocked' && mic !== 'ask'} change={changeTurn} palette={palette} disabled={busy}/></View>}
            {(readerTurn || older || !!recording) && <View style={{ flexDirection: readerTurn && moment === 'silent' && stackHelp ? 'column' : 'row', gap: 10, flex: wideToolbar ? 1 : undefined }}>
              {/* Nothing heard yet: two ways on take the place of the button, so the page keeps its size. */}
              {readerTurn && moment === 'silent' ? <>
                {recording && <ReaderControl label="Let Sprout read" icon="volume" variant="secondary" small={compact} palette={palette} disabled={busy || suspended} onPress={() => changeTurn('sprout')} style={{ flex: stackHelp ? undefined : 1, paddingHorizontal: 5 }}/>}
                <ReaderControl label="Try again" icon="mic" variant="secondary" small={compact} palette={palette} disabled={busy || suspended} onPress={tryAgain} style={{ flex: stackHelp ? undefined : 1, paddingHorizontal: 5 }}/>
              </> : readerTurn && <ReaderControl label={moment === 'opening' ? 'Getting ready…' : live ? 'Stop listening' : moment === 'done' ? 'Read it again' : place?.started ? 'Keep reading' : 'Start reading'}
                icon={live && moment !== 'opening' ? 'pause' : 'mic'} variant={live ? 'secondary' : 'primary'} small={compact} palette={palette} disabled={moment === 'opening' || busy} onPress={readAloud} style={{ flex: 1, paddingHorizontal: 5 }}/>}
              {older && <ReaderControl label={voice.status === 'requesting' ? 'Getting ready…' : voice.status === 'listening' ? 'Stop listening' : 'Listen to me'} accessibilityLabel={voice.status === 'requesting' ? 'Getting ready' : voice.status === 'listening' ? 'Stop listening' : canListen ? 'Listen as I read' : 'Ask a grown-up to turn on listening'} icon={voice.status === 'listening' ? 'pause' : 'mic'} variant="secondary" small={compact} palette={palette} disabled={voice.status === 'requesting' || busy} onPress={listen} style={{ flex: 1, paddingHorizontal: 5 }}/>}
              {recording && !readerTurn && <ReaderControl label={anySpeaking ? 'Stop reading' : focus ? 'Hear sentence' : 'Read to me'} accessibilityLabel={anySpeaking ? 'Stop reading to me' : focus ? 'Hear this sentence' : 'Hear this page'} icon={anySpeaking ? 'pause' : 'volume'} variant="primary" small={compact} palette={palette} disabled={busy || voice.status === 'requesting'} onPress={hearText} style={{ flex: 1, paddingHorizontal: 5 }}/>}
            </View>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, justifyContent: 'space-between' }}>
              <ReaderControl label={wideToolbar ? previous.label : undefined} accessibilityLabel={previous.label} icon="chevron-left" palette={palette} disabled={previous.disabled || busy} onPress={() => void move(previous)} style={{ minWidth: 44, paddingHorizontal: wideToolbar ? 10 : 0 }}/>
              <ReaderControl label="Pause" accessibilityLabel="Pause and take a break" icon="pause" small palette={palette} disabled={busy} onPress={takeBreak} style={{ paddingHorizontal: 5 }}/>
              <ReaderControl testID="next-page" label={nextLabel} variant="primary" palette={palette} disabled={busy} onPress={() => void move(nextStep)} style={{ flex: wideToolbar ? undefined : 1, maxWidth: 230, minWidth: wideToolbar ? 148 : undefined, paddingHorizontal: compact ? 13 : 20 }}/>
            </View>
          </View>)}
        {mode === 'quiz' && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          <Text style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 22, fontWeight: '700', color: palette.muted, flex: 1 }}>{{ ask: 'Choose one answer.', clue: 'Try again with the clue.', show: 'Try again. Tap the answer.', found: againLines.found }[help]}</Text>
          <ReaderControl label={questionIndex === story.questions.length - 1 ? 'Finish my story' : 'Next question'} variant="primary" palette={palette} onPress={() => void nextQuestion()} disabled={!tries.found || busy} style={{ flexShrink: 1, maxWidth: compact ? 180 : 240, paddingHorizontal: 12 }}/>
        </View>}
        {mode === 'result' && <View style={{ alignSelf: 'center', width: '100%', maxWidth: 440, gap: 10, flexDirection: 'row' }}>
          {!daily && <ReaderControl label="Read it again" accessibilityLabel="Read it again from the first page" icon="refresh" variant="secondary" palette={palette} disabled={busy} onPress={() => void readAgain()} style={{ flex: 1, paddingHorizontal: 8 }}/>}
          <ReaderControl label={daily ? 'Go to paper' : 'Close story'} icon="leaf" variant="primary" palette={palette} disabled={busy}
            onPress={() => daily ? void transition(daily.onPaper) : void exit()} style={{ flex: 1, paddingHorizontal: 8 }}/>
        </View>}
      </View>
    </View>
    {comfortOpen && <ReadingComfortSheet settings={settings} onChange={onComfortChange} onClose={() => setComfortOpen(false)}/>}
  </View>;
}
