import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LearningGoal } from './LearningGoal';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Level, PracticeResult as SavedResult } from './types';
import { Workshop,WorkshopShelf } from './Workshop';
import type {Topic} from './growth';
import type {SavedWord} from './types';
import { GameShelf, LearningGame } from './LearningGames';
import type { Game } from './games';
import { Icon } from './Artwork';
import { Body, Button, C, F, Heading, IconButton, Label, R, shadow, styles, Text, TrioBadge } from './ui';
import { coachFor, coachLines, praise, tryAgain, why } from './coach';
import { CoachBubble, CoachFace } from './CoachBubble';
import { useOpeningLine, useReadingVoice } from './useReadingVoice';
import { useRoom } from './useRoom';
import { exerciseLine } from './book-labels';
import { againLines, canTry, helpFor, noTries, tryAnswer } from './tries';
import {
  getPracticeQuestions, practiceActivities, practiceModel, sentenceAnswerMatches,
  type PracticeActivity, type PracticeQuestion, type PracticeResult,
} from './phonics-content';

export type PracticeScreenProps = {
  pathCard?: React.ReactNode; words?:SavedWord[];quiet?:boolean;spanish?:boolean;initialWorkshop?:Topic;
  level: Level;
  history?: SavedResult[];
  onClose: () => void;
  onComplete: (result: PracticeResult) => void;
  speechRate: number;
  initialActivity?: PracticeActivity;
  embedded?: boolean;
  onWords?: () => void;
  savedWordCount?: number;
  /** False on the landing page; true while an activity or its results are open. */
  onActivityChange?: (active: boolean) => void;
};
type Phase = 'picker' | 'intro' | 'questions' | 'complete';
const P = { green: C.greenDark, ink: C.ink, paper: C.paper, white: C.white, muted: C.muted, line: C.line, gold: C.sun, warm: C.sunTint, sage: C.mint };
const markTone = {
  phonics: { bg: C.mint, ink: C.greenDark, bar: C.green },
  sentences: { bg: C.sunTint, ink: C.sunInk, bar: C.sunDark },
  vocabulary: { bg: C.skyTint, ink: C.skyInk, bar: C.sky },
};

function ActivityMark({ activity, compact = false, small = false }: { activity: PracticeActivity; compact?: boolean; small?: boolean }) {
  const tone = markTone[activity];
  return <View aria-hidden accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[s.activityMark, { width: compact ? 76 : 112, height: compact ? 84 : 116, backgroundColor: tone.bg }, small && { transform: [{ scale: .82 }], marginHorizontal: -7, marginVertical: -8 }]}>
    {activity === 'phonics' ? <>
      <Text style={[s.markLetters, { fontSize: compact ? 36 : 54, lineHeight: compact ? 42 : 62, color: tone.ink }]}>at</Text>
      <View style={{ width: compact ? 35 : 49, height: 4, borderRadius: 2, backgroundColor: tone.bar }}/>
      <Text style={{ fontSize: compact ? 13 : 14, fontWeight: '700', letterSpacing: 1, marginTop: 5, color: tone.ink }}>c · m · h</Text>
    </> : activity === 'sentences' ? <>
      <Text style={[s.markLetters, { fontSize: compact ? 21 : 29, lineHeight: compact ? 25 : 34, color: tone.ink }]}>I can</Text>
      <Text style={[s.markLetters, { fontSize: compact ? 21 : 29, lineHeight: compact ? 25 : 34, color: tone.ink }]}>read.</Text>
      <View style={{ width: compact ? 40 : 60, height: 4, borderRadius: 2, backgroundColor: tone.bar, marginTop: 6 }}/>
    </> : <>
      <Text style={[s.markLetters, { fontSize: compact ? 33 : 49, lineHeight: compact ? 40 : 58, color: tone.ink }]}>Aa</Text>
      <View style={{ position: 'absolute', bottom: compact ? 8 : 12, right: compact ? 7 : 11, backgroundColor: P.white, borderRadius: 20, padding: 4 }}><Icon name="search" size={compact ? 17 : 24} color={tone.ink} weight={2.6}/></View>
    </>}
  </View>;
}

function answerText(question: PracticeQuestion) {
  if (question.kind === 'sentences') return question.answer;
  if (question.kind === 'vocabulary') return question.options[question.correctIndex];
  const family = question.families[question.correctIndex];
  return family.ending + ' as in ' + family.examples.join(' and ');
}

function spokenQuestion(question: PracticeQuestion): string {
  if (question.kind === 'phonics') return `${question.prompt} The word is ${question.word}.`;
  if (question.kind === 'vocabulary') return `${question.context} ${question.prompt}`;
  return question.prompt;
}

/** What to try after one miss. It points at the clue and leaves the answer to find. */
const nextTry = {
  phonics: 'Say the word slowly. Listen to how it ends.',
  sentences: 'Move a word or choose a different one.',
  vocabulary: 'Read the sentence again. Which words give a clue?',
};

export function PracticeScreen({ pathCard,words=[],quiet,spanish,initialWorkshop,history = [], level, onClose, onComplete, speechRate, initialActivity, embedded = false, onWords, savedWordCount = 0, onActivityChange }: PracticeScreenProps) {
  const { width } = useWindowDimensions();
  const [topic,setTopic]=useState<Topic|undefined>(initialWorkshop);
  const [game,setGame] = useState<Game | null>(null);
  const [layoutWidth, setLayoutWidth] = useState(0);
  const availableWidth = layoutWidth || width;
  const narrow = availableWidth < 600;
  const wide = availableWidth >= 980;
  // A phone, or a tablet on its side: an activity page is drawn closer so it fits without scrolling.
  const room = useRoom();
  // An iPhone SE or mini is narrower as well as shorter, so its lines wrap sooner and it is drawn tightest.
  const snug = narrow || room.snug, tight = snug && room.height < 740;
  const [activity, setActivity] = useState<PracticeActivity | null>(initialActivity ?? null);
  const [phase, setPhase] = useState<Phase>(initialActivity ? 'intro' : 'picker');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [tries, setTries] = useState(noTries<number | string>);
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const advancing = useRef(false);
  const saved = useRef(false);
  const mounted = useRef(true);
  const operation = useRef(0);
  const activityChanged = useRef(onActivityChange);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const questions = useMemo(() => activity ? getPracticeQuestions(activity, level) : [], [activity, level]);
  const question = questions[questionIndex];
  const metadata = practiceActivities.find((item) => item.id === activity);
  const model = activity ? practiceModel(activity, level) : null;
  const voice = useReadingVoice(`practice:${level}:${activity ?? 'picker'}:${phase}:${questionIndex}`);
  const completedCorrect = answers.filter(Boolean).length;
  const found = tries.found, help = helpFor(tries);
  const completedQuestions = questionIndex + Number(found);
  const wordCount = Number.isFinite(savedWordCount) ? Math.max(0, Math.floor(savedWordCount)) : 0;
  const playbackError = /^(No recording|Audio|The microphone is still closing)/.test(voice.error) ? voice.error : '';

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; operation.current += 1; activityChanged.current?.(false); };
  }, []);
  useEffect(() => {
    activityChanged.current = onActivityChange;
    onActivityChange?.(!!topic || !!game || phase !== 'picker');
  }, [topic,game, phase, onActivityChange]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [phase, questionIndex, activity]);
  useEffect(() => {
    operation.current += 1;
    setActivity(initialActivity ?? null); setPhase(initialActivity ? 'intro' : 'picker');
    setQuestionIndex(0); setTries(noTries<number | string>()); setSelectedWords([]); setAnswers([]);
    saved.current = false; advancing.current = false; setBusy(false);
  }, [level, initialActivity]);

  const say = (text: string | string[]) => { if (!advancing.current && mounted.current) void voice.speak(text, speechRate); };
  const resetQuestion = () => {
    setTries(noTries<number | string>()); setSelectedWords([]);
  };
  const chooseActivity = (next: PracticeActivity) => {
    operation.current += 1;
    voice.reset(); setActivity(next); setQuestionIndex(0); setAnswers([]); resetQuestion();
    saved.current = false; advancing.current = false; setBusy(false); setPhase('intro');
  };
  const showPicker = () => {
    voice.reset(); setActivity(null); setPhase('picker'); setQuestionIndex(0); setAnswers([]);
    resetQuestion(); saved.current = false;
  };
  const leave = async (toPicker: boolean) => {
    if (advancing.current) return;
    advancing.current = true; setBusy(true);
    const token = ++operation.current;
    await voice.stop();
    if (!mounted.current || token !== operation.current) return;
    if (toPicker) { showPicker(); advancing.current = false; setBusy(false); }
    else onClose();
  };
  const chooseAnswer = (index: number) => {
    if (!question || question.kind === 'sentences') return;
    voice.reset(); setTries(tryAnswer(tries, index, question.correctIndex));
  };
  const addWord = (index: number) => {
    if (found || question?.kind !== 'sentences') return;
    setSelectedWords((current) => current.includes(index) || current.length >= question.wordCount ? current : [...current, index]);
  };
  const built = question?.kind === 'sentences' ? selectedWords.map((index) => question.words[index]).join(' ') : '';
  const checkSentence = () => {
    if (question?.kind !== 'sentences' || selectedWords.length !== question.wordCount) return;
    voice.reset(); setTries(tryAnswer<number | string>(tries, sentenceAnswerMatches(question, selectedWords) ? question.answer : built, question.answer));
  };
  const nextQuestion = async () => {
    if (!found || !question || !activity || advancing.current) return;
    advancing.current = true; setBusy(true);
    const token = ++operation.current;
    await voice.stop();
    if (!mounted.current || token !== operation.current) return;
    const nextAnswers = [...answers, tries.first === (question.kind === 'sentences' ? question.answer : question.correctIndex)];
    setAnswers(nextAnswers);
    if (questionIndex + 1 < questions.length) {
      resetQuestion(); setQuestionIndex((current) => current + 1);
    } else {
      setPhase('complete');
      if (!saved.current) {
        saved.current = true;
        onComplete({ activity, correct: nextAnswers.filter(Boolean).length, total: questions.length, completedAt: new Date().toISOString() });
      }
    }
    advancing.current = false; setBusy(false);
  };

  const direction = !activity ? '' : coachLines[activity === 'phonics' ? 'phonicsStart' : activity];
  useOpeningLine(voice, ['intro', activity].join(), direction, speechRate, phase === 'intro' && !!activity);
  // A question says itself as it opens, and again after a try that needs one more look.
  const card = !question ? [] : question.kind === 'phonics' ? [question.prompt, question.word] : [spokenQuestion(question)];
  const opening = help === 'clue' && question ? [tryAgain, why[question.kind], ...card] : help === 'show' ? [againLines.show, ...card] : card;
  useOpeningLine(voice, [activity, phase, questionIndex, tries.missed.length].join(), opening, speechRate, phase === 'questions' && !!question && !found);
  useOpeningLine(voice, ['found', activity, questionIndex].join(), question ? [againLines.found, `${answerText(question)}. ${question.explanation}`] : '', speechRate, phase === 'questions' && !!question && found);

  const hearChoices = () => {
    if (!question) return;
    if (question.kind === 'phonics') say(question.families.map((family, index) => `Family ${index + 1}: ${family.examples.join(', ')}.`).join(' '));
    else if (question.kind === 'vocabulary') say(question.options.map((option, index) => `Choice ${index + 1}: ${option}.`).join(' '));
    else say(`The words are: ${question.words.join('. ')}.`);
  };

  const hearSentence = () => { if (question?.kind === 'sentences') say(sentenceAnswerMatches(question, selectedWords) ? question.answer : selectedWords.map((index) => question.words[index])); };
  /** On a phone, a found answer stands alone with its explanation, so the page and the way on fit together. */
  const answerOnly = snug && found;
  // A long sentence gets smaller tiles on a phone, so the sentence and the word bank stay on screen together.
  const long = snug && question?.kind === 'sentences' && question.wordCount >= 6;
  const token = long ? s.wordTokenLong : snug ? s.wordTokenSnug : undefined, tokenText = long ? s.tokenTextLong : snug ? s.tokenTextSnug : undefined;
  /**
   * Where the coach speaks. The direction is there while the question is open. After a miss the clue takes its
   * place, and after the answer is found the explanation does, so the page keeps its size.
   */
  const coachSpot = !question ? null : help === 'ask'
    ? <CoachBubble large={question.kind === 'sentences'} coach={coachFor[question.kind]} text={question.prompt} spoken={question.kind === 'vocabulary' ? spokenQuestion(question) : undefined} voice={voice} rate={speechRate} compact={snug}/>
    : <View key={help + tries.missed.length} accessibilityLiveRegion="polite" onLayout={(event) => scroll.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - 18), animated: false })} style={[s.feedback, { backgroundColor: found ? C.mint : C.sunTint }, snug && s.feedbackSnug, tight && s.feedbackTight]}>
      <View style={[styles.row, { gap: 12 }]}>
        <CoachFace coach={coachFor[question.kind]} size={tight ? 40 : snug ? 46 : 60}/>
        <Text accessibilityRole="header" style={[s.display, { fontSize: tight ? 20 : snug ? 22 : found ? 27 : 25, lineHeight: tight ? 25 : snug ? 28 : found ? 35 : 32, flex: 1 }]}>{againLines[help]}</Text>
        {found && snug && <IconButton name="volume" label="Hear the explanation" disabled={busy} onPress={() => say(`${answerText(question)}. ${question.explanation}`)} style={[s.audioButton, { width: 44, height: 44, backgroundColor: C.white }]}/>}
      </View>
      {found && question.kind === 'sentences' && <View style={{ gap: snug ? 4 : 6, padding: snug ? 10 : 14, borderRadius: R.md, backgroundColor: C.white }}><Label style={{ color: P.muted }}>A SENTENCE THAT MATCHES</Label><Text style={{ fontSize: snug ? 20 : 22, lineHeight: snug ? 28 : 33, color: P.ink }}>{answerText(question)}</Text></View>}
      <Body style={{ color: P.ink, fontSize: tight ? 16 : snug ? 17 : 18, lineHeight: tight ? 23 : snug ? 25 : 28 }}>{found ? question.explanation : help === 'clue' ? why[question.kind] + ' ' + nextTry[question.kind] : question.kind === 'sentences' ? 'Build this one to keep going: ' + question.answer : againLines.tap(answerText(question))}</Body>
      {found && !snug && <Button label="Hear the explanation" quiet icon="volume" disabled={busy} onPress={() => say(`${answerText(question)}. ${question.explanation}`)} style={{ alignSelf: 'flex-start', paddingLeft: 0 }}/>}
    </View>;
  /** The one button that moves the reader on. It is drawn under the page, outside the part that scrolls. */
  const forward = phase === 'intro' && activity && metadata && model
    ? <Button label={`Start ${questions.length} questions`} trailingIcon="chevron-right" disabled={busy} onPress={() => { voice.reset(); setPhase('questions'); }} style={{ minHeight: 54 }}/>
    : phase === 'questions' && question && found
      ? <Button label={questionIndex + 1 === questions.length ? 'See my practice' : 'Next question'} trailingIcon="chevron-right" onPress={() => void nextQuestion()} disabled={busy} style={{ minHeight: 54 }}/>
      : phase === 'questions' && question?.kind === 'sentences'
        ? <Button label="Check my sentence" disabled={selectedWords.length !== question.wordCount || tries.missed.includes(built) || busy} onPress={checkSentence} style={{ minHeight: 54 }}/>
        : phase === 'complete' && activity
          ? <Button label="Choose another activity" trailingIcon="chevron-right" onPress={() => void leave(true)} disabled={busy} style={{ minHeight: 54 }}/>
          : null;

  const collection = onWords ? <View style={[s.collection, { width: wide ? 274 : '100%', alignSelf: 'flex-start' }]}>
    <View style={[styles.between, { gap: 12 }]}><Label style={{ color: C.mintDeep }}>YOUR COLLECTION</Label><Icon name="leaf" size={23} color={P.gold} weight={2.4}/></View>
    <Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: 60, lineHeight: 66, color: P.gold, marginTop: 4 }}>{wordCount}</Text>
    <Heading style={{ color: P.white, fontSize: 26, lineHeight: 32 }}>Saved words</Heading>
    <Body style={{ color: '#E3F2E8', fontSize: 16, lineHeight: 24 }}>{wordCount > 0 ? 'Return to the words you found in your stories. Listen, remember, and try them again.' : 'Good words are worth keeping. Save one while you read, then revisit it here.'}</Body>
    <Button label="Open saved words" sunny trailingIcon="chevron-right" onPress={onWords} style={{ marginTop: 8 }}/>
  </View> : null;

  if(topic)return <Workshop topic={topic} words={words} history={history} quiet={quiet} spanish={spanish} rate={speechRate} close={()=>setTopic(undefined)} onComplete={onComplete}/>;
  if (game) return <LearningGame quiet={quiet} spanish={spanish} game={game} history={history} speechRate={speechRate} level={level} close={() => setGame(null)} onComplete={onComplete}/>;
  return <View onLayout={(event) => setLayoutWidth(event.nativeEvent.layout.width)} style={{ flex: 1, backgroundColor: P.paper }}>
    {(!embedded || phase !== 'picker') && <View style={s.header}>
      <View style={[styles.between, { width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 14 }]}>
        <IconButton name={phase === 'picker' ? 'close' : 'chevron-left'} label={phase === 'picker' ? 'Close practice' : 'Back to practice activities'} onPress={() => void leave(phase !== 'picker')} disabled={busy} style={{ width: 48, height: 48 }}/>
        <View style={{ flex: 1, gap: 1 }}><Label style={{ color: P.muted }}>{phase === 'questions' ? `QUESTION ${questionIndex + 1} OF ${questions.length}` : 'PRACTICE'}</Label><Text style={{ fontFamily: F.display, fontSize: 19, lineHeight: 25, color: P.ink }}>{metadata?.title ?? 'Choose an activity'}</Text></View>
        {/* Stop sits here while a voice plays, so the page under it keeps its size. */}
        {voice.speaking ? <View accessibilityLiveRegion="polite"><Button small quiet label="Stop" accessibilityLabel="Stop voice help" icon="pause" onPress={() => void voice.stop()} style={{ paddingHorizontal: 10 }}/></View>
          : !narrow && <Text style={{ fontSize: 14, fontWeight: '700', color: P.muted }}>{level} group</Text>}
      </View>
    </View>}
    {phase === 'questions' && <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: questions.length, now: completedQuestions }} accessibilityLabel="Questions answered" style={{ height: 6, backgroundColor: C.sand }}>
      <View style={{ height: 6, backgroundColor: C.green, borderTopRightRadius: 3, borderBottomRightRadius: 3, width: `${questions.length ? completedQuestions / questions.length * 100 : 0}%` }}/>
    </View>}

    <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: narrow ? 16 : 38, paddingTop: phase === 'picker' ? (narrow ? 12 : 32) : tight ? 8 : snug ? 12 : 32, paddingBottom: phase === 'picker' ? 46 : tight ? 8 : snug ? 12 : 24 }}>
      <View style={{ width: '100%', maxWidth: phase === 'picker' ? 1120 : 740, alignSelf: 'center', gap: phase === 'picker' ? (narrow ? 18 : 26) : tight ? 8 : snug ? 14 : 26 }}>
        {phase === 'picker' && <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <View style={{ flex: 1, gap: 5 }}>
              <Label>THE PRACTICE ROOM</Label>
              <Text accessibilityRole="header" style={[s.display, { fontSize: narrow ? 32 : 44, lineHeight: narrow ? 39 : 52 }]}>Choose an activity</Text>
              {!narrow && <Body style={{ maxWidth: 560 }}>Choose a sound lesson or a favorite activity.</Body>}
            </View>
            {availableWidth >= 760 && <TrioBadge size={96}/>}
          </View>
          {!narrow && pathCard}
          <GameShelf level={level} history={history} open={id=>{voice.reset();setGame(id)}}/>
          {narrow && pathCard}
          <WorkshopShelf history={history} open={setTopic}/>
          <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'flex-start', gap: wide ? 38 : 30 }}>
            <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%' }}>
              <View style={[styles.between, { gap: 12, paddingBottom: 14, flexWrap: 'wrap' }]}><Text accessibilityRole="header" style={[s.display, { fontSize: 24, lineHeight: 31 }]}>Reading skills</Text><Text style={{ color: P.muted, fontSize: 14, fontWeight: '700' }}>{level} group</Text></View>
              <View style={{ gap: 12 }}>
                {practiceActivities.map((item) => {
                  const count = getPracticeQuestions(item.id, level).length;
                  return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.id === 'phonics' ? 'Sounds' : item.id === 'sentences' ? 'Sentences' : 'Meaning'}. ${item.title}. ${item.subtitle} ${exerciseLine(item.id, level)}. ${count} questions. Begin activity.`}
                    onPress={() => chooseActivity(item.id)} style={({ pressed }) => [s.activityRow, { gap: narrow ? 14 : 20, backgroundColor: pressed ? P.sage : P.white, transform: [{ scale: pressed ? .99 : 1 }] }]}>
                    <ActivityMark activity={item.id} compact={narrow || wide}/>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={{ fontSize: 13, lineHeight: 18, fontWeight: '800', letterSpacing: 1.1, color: markTone[item.id].ink }}>{item.id === 'phonics' ? 'SOUNDS' : item.id === 'sentences' ? 'SENTENCES' : 'MEANING'}</Text>
                      <Text style={[s.display, { fontSize: narrow ? 21 : 24, lineHeight: narrow ? 27 : 30 }]}>{item.title}</Text>
                      <Body style={{ fontSize: 15, lineHeight: 22 }}>{item.subtitle}</Body>
                      <Text style={{ fontSize: 13, lineHeight: 18, color: P.muted }}>{exerciseLine(item.id, level)}</Text>
                      <Text style={{ fontSize: 13, lineHeight: 19, fontWeight: '700', color: P.green, marginTop: 2 }}>{count} questions</Text>
                    </View>
                    <View style={s.rowArrow}><Icon name="chevron-right" size={20} color={P.green} weight={2.6}/></View>
                  </Pressable>;
                })}
              </View>
              <Text style={{ fontSize: 15, lineHeight: 23, color: P.muted, paddingTop: 16 }}>Each activity begins with an example. Take your time; you can hear the words whenever you need them.</Text>
            </View>
            {collection}
          </View>
        </>}

        {phase === 'intro' && activity && metadata && model && <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: snug ? 14 : 27, paddingTop: 2 }}>
            {/* On the shortest phone the title has the row to itself. */}
            {!tight && <ActivityMark activity={activity} compact={snug} small={snug}/>}
            <View style={{ flex: 1, gap: snug ? 3 : 10 }}><Label style={{ color: P.muted, fontSize: 13 }}>{level.toUpperCase()} GROUP · {questions.length} QUESTIONS</Label><Text accessibilityRole="header" style={[s.display, { fontSize: snug ? 26 : 43, lineHeight: snug ? 32 : 50 }]}>{model.title}</Text></View>
          </View>
          {/* This page already fills a phone, so the line waits for a taller window. */}
          <LearningGoal id={activity} color={P.green} min={900}/>
          <View style={[s.example, snug && { padding: 16, gap: tight ? 6 : 10 }]}>
            <View style={[styles.between, { gap: 12 }]}><Label style={{ color: P.green, fontSize: 13 }}>FIRST, AN EXAMPLE</Label><IconButton name="volume" label="Hear the worked example" disabled={busy} onPress={() => say(`${model.example}. ${model.explanation}`)} style={[s.audioButton, snug && { width: 44, height: 44 }]}/></View>
            <Text style={[s.display, { fontSize: snug ? 25 : 36, lineHeight: snug ? 33 : 48 }]}>{model.example}</Text>
            <Body style={{ color: P.ink, fontSize: snug ? 17 : 18, lineHeight: snug ? 25 : 29 }}>{model.explanation}</Body>
          </View>
          <View style={{ gap: 10 }}>{!snug && <Text style={{ fontSize: 17, fontWeight: '600', color: P.ink }}>Now it’s your turn.</Text>}
            <CoachBubble coach={coachFor[activity]} text={direction} voice={voice} rate={speechRate} compact={snug}/>
          </View>
        </>}

        {phase === 'questions' && question && metadata && <>
          {question.kind === 'phonics' && <>
            <View style={[s.focusWord, snug && { paddingVertical: 12, gap: 4 }]}>
              <Label style={{ color: P.muted, fontSize: 13 }}>FIND THIS WORD’S FAMILY</Label>
              {/* On a phone the speaker sits beside the word, so the three families stay on screen under it. */}
              <View style={[styles.row, { gap: 14, justifyContent: 'center' }]}>
                <Text style={[s.display, { fontSize: snug ? 58 : 90, lineHeight: snug ? 68 : 104, textAlign: 'center' }]}>{question.word}</Text>
                {snug && <IconButton name="volume" label="Hear the word" disabled={busy} onPress={() => say(question.word)} style={[s.audioButton, { width: 44, height: 44 }]}/>}
              </View>
              <View style={{ width: 56, height: 5, borderRadius: 3, backgroundColor: P.gold }}/>
              {!snug && <Button label="Hear the word" quiet icon="volume" disabled={busy} onPress={() => say(question.word)}/>}
            </View>
            {coachSpot}
            <View style={{ gap: snug ? 8 : 12 }}>
              {question.families.map((family, index) => {
                const tried = tries.missed.includes(index), off = !canTry<number | string>(tries, index, question.correctIndex) || busy;
                const right = index === question.correctIndex && (found || help === 'show');
                if (answerOnly && !right) return null;
                return <View key={family.ending} style={[s.choice, { borderColor: right ? P.green : P.line, backgroundColor: right ? P.sage : tried ? P.paper : P.white }]}>
                  <Pressable accessibilityRole="radio" accessibilityLabel={`${family.ending} family: ${family.examples.join(' and ')}${tried ? ', ' + againLines.tried.toLowerCase() : right && !found ? ', tap this one' : ''}`} aria-checked={right && found} accessibilityState={{ checked: right && found, disabled: off }} disabled={off} onPress={() => chooseAnswer(index)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: snug ? 12 : 16, paddingHorizontal: narrow ? 14 : 20, paddingVertical: snug ? 8 : 20, minHeight: snug ? 68 : 92 }}>
                    <View style={{ width: narrow ? 50 : 66, alignItems: 'center' }}><Text style={[s.display, { fontSize: snug ? 26 : 29 }]}>{family.ending}</Text></View>
                    <View style={{ flex: 1, gap: snug ? 0 : 4 }}><Text style={{ fontSize: 19, lineHeight: snug ? 26 : 28, color: P.ink }}>{family.examples.join(' · ')}</Text>{(right || tried) && <Text style={{ color: right ? P.green : P.muted, fontSize: 14, lineHeight: 19 }}>{right ? (found ? 'Same word family' : 'Tap this one') : againLines.tried}</Text>}</View>
                    {right && found && !narrow && <Icon name="check" size={22} color={P.green}/>}
                  </Pressable>
                  <IconButton name="volume" label={`Hear ${family.examples.join(' and ')}`} disabled={busy} onPress={() => say(family.examples.join('. '))} style={[s.audioButton, { marginRight: 10 }, snug && { width: 44, height: 44 }]}/>
                </View>;
              })}
            </View>
          </>}

          {question.kind === 'sentences' && <>
            {coachSpot}
            {/* Once the sentence is found the card above shows it, so the page is one card and the way on. */}
            {!answerOnly && <View style={{ gap: long ? 4 : snug ? 6 : 13 }}>
              <View style={[styles.between, { gap: 8, minHeight: snug ? 44 : undefined }]}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: P.ink, flex: 1 }}>Your sentence<Text style={{ fontSize: 14, fontWeight: '400', color: P.muted }}>{'   '}{selectedWords.length} of {question.wordCount} words</Text></Text>
                {snug && <>
                  <IconButton name="volume" label="Hear my sentence" disabled={selectedWords.length === 0 || busy} onPress={hearSentence} style={[s.audioButton, { width: 44, height: 44 }]}/>
                  <IconButton name="refresh" label="Start again" disabled={selectedWords.length === 0 || found || busy} onPress={() => setSelectedWords([])} style={[s.audioButton, { width: 44, height: 44, backgroundColor: C.sand }]}/>
                </>}
              </View>
              <View style={{ minHeight: tight ? 62 : snug ? 72 : 126, borderRadius: R.lg, padding: long ? 6 : snug ? 9 : 16, borderWidth: 2, borderColor: found ? C.green : C.lineDark, borderStyle: found ? 'solid' : 'dashed', backgroundColor: P.white, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', gap: snug ? 6 : 9 }}>
                {selectedWords.length === 0 ? <Text style={{ fontSize: 18, lineHeight: 28, color: P.muted, alignSelf: 'center', paddingHorizontal: 6 }}>Tap a word below to begin.</Text> : selectedWords.map((index, position) => <Pressable key={`${question.id}-${index}`} accessibilityRole="button" accessibilityLabel={`${question.words[index]}, word ${position + 1}. Tap to put it back.`} accessibilityState={{ disabled: found }} disabled={found} onPress={() => setSelectedWords((current) => current.filter((item) => item !== index))} style={({ pressed }) => [s.wordToken, token, { backgroundColor: P.sage, borderColor: C.mintDeep, opacity: pressed ? .7 : 1 }]}><Text style={[s.tokenText, tokenText]}>{question.words[index]}</Text></Pressable>)}
              </View>
              {!snug && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 }}>
                <Button quiet label="Hear my sentence" icon="volume" disabled={selectedWords.length === 0 || busy} onPress={hearSentence} style={{ paddingHorizontal: 4 }}/>
                <Button quiet label="Start again" icon="refresh" disabled={selectedWords.length === 0 || found || busy} onPress={() => setSelectedWords([])} style={{ paddingHorizontal: 4 }}/>
              </View>}
            </View>}
            {!answerOnly && <View style={{ gap: long ? 4 : snug ? 6 : 13 }}>
              <View style={[styles.between, { gap: 8 }]}>
                <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: '600', color: P.ink }}>Choose your words</Text>{snug && <Text style={{ fontSize: 14, lineHeight: 19, color: P.muted }}>One word is extra. You will not need it.</Text>}</View>
                <IconButton name="volume" label="Hear all available words" disabled={busy} onPress={hearChoices} style={[s.audioButton, snug && { width: 44, height: 44 }]}/>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: snug ? 6 : 10 }}>{question.words.map((word, index) => {
                const used = selectedWords.includes(index);
                const disabled = used || found || selectedWords.length >= question.wordCount || busy;
                return <Pressable key={`${question.id}-bank-${index}`} accessibilityRole="button" accessibilityLabel={`${word}${used ? ', already in your sentence' : ', add to your sentence'}`} accessibilityState={{ disabled }} disabled={disabled} onPress={() => addWord(index)} style={({ pressed }) => [s.wordToken, token, { opacity: used ? .35 : pressed ? .7 : 1, backgroundColor: P.white, borderColor: C.lineDark }]}><Text style={[s.tokenText, tokenText]}>{word}</Text></Pressable>;
              })}</View>
              {!snug && <Text style={{ fontSize: 16, lineHeight: 25, color: P.muted }}>One word is extra. You will not need it.</Text>}
            </View>}
          </>}

          {question.kind === 'vocabulary' && <>
            <View style={[s.example, snug && { padding: 14, gap: 6 }]}>
              <Label style={{ color: P.green, fontSize: 13 }}>READ FOR CLUES</Label>
              <Text style={[s.display, { fontSize: tight ? 21 : snug ? 23 : 34, lineHeight: tight ? 29 : snug ? 32 : 47 }]}>{question.context}</Text>
            </View>
            <View style={{ gap: snug ? 4 : 8 }}>{coachSpot}{!found && <Button label="Hear the choices" quiet small={snug} icon="volume" disabled={busy} onPress={hearChoices} style={{ alignSelf: 'flex-start', paddingLeft: 0 }}/>}</View>
            <View style={{ gap: tight ? 6 : snug ? 8 : 12 }}>{question.options.map((option, index) => {
              const tried = tries.missed.includes(index), off = !canTry<number | string>(tries, index, question.correctIndex) || busy;
              const right = index === question.correctIndex && (found || help === 'show');
              if (answerOnly && !right) return null;
              return <Pressable key={option} accessibilityRole="radio" aria-checked={right && found} accessibilityState={{ checked: right && found, disabled: off }} accessibilityLabel={option + (tried ? ', ' + againLines.tried.toLowerCase() : right && !found ? ', tap this one' : '')} disabled={off} onPress={() => chooseAnswer(index)} style={({ pressed }) => [s.choice, { paddingHorizontal: snug ? 14 : 20, paddingVertical: snug ? 7 : 20, minHeight: tight ? 50 : snug ? 62 : 78, gap: snug ? 12 : 16, borderColor: right ? P.green : P.line, backgroundColor: right ? P.sage : tried ? P.paper : P.white, opacity: pressed ? .8 : 1 }]}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: right && found ? C.green : C.sand, alignItems: 'center', justifyContent: 'center' }}>{right && found ? <Icon name="check" size={18} color={C.white} weight={3}/> : <Text style={{ color: P.ink, fontWeight: '800', fontSize: 15 }}>{String.fromCharCode(65 + index)}</Text>}</View>
                <View style={{ flex: 1 }}><Text style={{ fontSize: 19, lineHeight: snug ? 25 : 28, color: tried ? P.muted : P.ink }}>{option}</Text>{(tried || (right && !found)) && <Text style={{ fontSize: 14, lineHeight: tight ? 17 : 20, fontWeight: '700', color: tried ? P.muted : P.green }}>{tried ? againLines.tried : 'Tap this one'}</Text>}</View>
              </Pressable>;
            })}</View>
          </>}
        </>}

        {phase === 'complete' && activity && metadata && <>
          <View style={{ gap: snug ? 6 : 14, paddingTop: snug ? 2 : 8 }}><Label>PRACTICE COMPLETE</Label><Text accessibilityRole="header" style={[s.display, { fontSize: snug ? 30 : 52, lineHeight: snug ? 37 : 60 }]}>Another good{`\n`}moment of practice.</Text><Body style={{ fontSize: snug ? 17 : 18, lineHeight: snug ? 25 : 29, color: P.muted }}>You finished {metadata.title.toLowerCase()} and explored every explanation.</Body></View>
          <View style={{ backgroundColor: P.green, borderRadius: R.xl, padding: snug ? 16 : 30, gap: snug ? 12 : 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: snug ? 16 : 22, flexWrap: 'wrap' }}><Text style={{ fontFamily: F.display, fontWeight: '600', color: P.gold, fontSize: snug ? 52 : 66, lineHeight: snug ? 58 : 76 }}>{completedCorrect}<Text style={{ color: C.mintDeep, fontSize: snug ? 28 : 32 }}> / {questions.length}</Text></Text><View style={{ paddingBottom: snug ? 6 : 12, flex: 1, minWidth: 150 }}><Text style={{ fontSize: snug ? 17 : 19, lineHeight: snug ? 23 : 29, color: P.white }}>Correct on{`\n`}your first try</Text></View></View>
            <View style={{ height: 1, backgroundColor: '#2F7556' }}/>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{answers.map((correct, index) => <View key={index} accessible accessibilityLabel={`Question ${index + 1}: ${correct ? 'correct on first try' : 'answer reviewed'}`} style={{ minWidth: 47, alignItems: 'center', gap: snug ? 5 : 9 }}><Text style={{ color: '#E3F2E8', fontSize: 13, fontWeight: '700' }}>{index + 1}</Text><View style={{ height: 42, width: 42, borderRadius: 21, backgroundColor: correct ? P.gold : '#2A7455', alignItems: 'center', justifyContent: 'center' }}><Icon name={correct ? 'star' : 'book'} size={20} color={correct ? C.sunInk : P.white} fill={correct ? C.sunInk : 'none'}/></View></View>)}</View>
            <Text style={{ fontSize: 15, lineHeight: snug ? 21 : 23, color: '#E3F2E8' }}>Learning from a clue is part of practice, too.</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: snug ? 8 : 12 }}><Button secondary small={snug} label="Try these questions again" icon="refresh" onPress={() => chooseActivity(activity)} disabled={busy} style={{ flex: snug ? 1.5 : 1 }}/><Button quiet small={snug} label="Back to reading" onPress={() => void leave(false)} disabled={busy} style={{ flex: 1 }}/></View>
        </>}
        {playbackError !== '' && <Text accessibilityLiveRegion="polite" style={{ fontSize: 16, lineHeight: 26, color: P.ink }}>{playbackError} You can keep practicing without audio.</Text>}
      </View>
    </ScrollView>
    {/* The way forward stays at the foot of the screen, so no one scrolls to find it. */}
    {forward && <View style={{ backgroundColor: P.white, borderTopWidth: 1, borderColor: P.line, paddingHorizontal: narrow ? 16 : 38, paddingTop: tight ? 8 : 10, paddingBottom: tight ? 8 : 12 }}>
      <View style={{ width: '100%', maxWidth: 740, alignSelf: 'center' }}>{forward}</View>
    </View>}
  </View>;
}

const s = StyleSheet.create({
  display: { fontFamily: F.display, fontWeight: '400', color: P.ink },
  header: { backgroundColor: P.paper, borderBottomWidth: 1, borderColor: P.line, paddingHorizontal: 18, paddingVertical: 10 },
  activityMark: { borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  markLetters: { fontFamily: F.display, fontWeight: '600' },
  activityRow: { padding: 12, paddingRight: 14, borderRadius: R.lg, borderWidth: 1, borderColor: P.line, flexDirection: 'row', alignItems: 'center', boxShadow: shadow.card },
  rowArrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: P.sage, alignItems: 'center', justifyContent: 'center' },
  collection: { backgroundColor: P.green, borderRadius: R.xl, padding: 24, gap: 10 },
  example: { padding: 22, backgroundColor: P.white, borderRadius: R.lg, borderWidth: 1, borderColor: P.line, gap: 16, boxShadow: shadow.card },
  audioButton: { borderRadius: 24, backgroundColor: P.sage, borderWidth: 0, width: 48, height: 48 },
  focusWord: { paddingHorizontal: 22, paddingVertical: 22, alignItems: 'center', backgroundColor: P.white, borderRadius: R.xl, borderWidth: 1, borderColor: P.line, gap: 8, boxShadow: shadow.card },
  choice: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: 18, overflow: 'hidden' },
  wordToken: { paddingHorizontal: 17, paddingVertical: 11, minHeight: 54, borderRadius: 14, borderWidth: 1.5, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' },
  tokenText: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: P.ink },
  feedback: { padding: 20, borderRadius: R.lg, gap: 14, marginTop: 4 },
  feedbackSnug: { padding: 14, gap: 8, marginTop: 0 },
  feedbackTight: { padding: 12, gap: 6 },
  wordTokenSnug: { paddingHorizontal: 14, paddingVertical: 7, minHeight: 46 },
  tokenTextSnug: { fontSize: 20, lineHeight: 26 },
  wordTokenLong: { paddingHorizontal: 9, paddingVertical: 6, minHeight: 44 },
  tokenTextLong: { fontSize: 17, lineHeight: 23 },
});
