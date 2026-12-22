import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { Level, PracticeResult as SavedResult } from './types';
import { GameShelf, LearningGame } from './LearningGames';
import type { Game } from './games';
import { Icon } from './Artwork';
import { Body, Button, F, Heading, IconButton, Label, styles } from './ui';
import { useReadingVoice } from './useReadingVoice';
import {
  getPracticeQuestions, practiceActivities, practiceModel, sentenceAnswerMatches,
  type PracticeActivity, type PracticeQuestion, type PracticeResult,
} from './phonics-content';

export type PracticeScreenProps = {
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
const P = { green: '#173F35', ink: '#182E29', paper: '#F6F7F5', white: '#FFFFFF', muted: '#4B6058', line: '#DCE3DC', gold: '#D8B76A', warm: '#F2ECDD', sage: '#E9EFE9' };

function ActivityMark({ activity, compact = false }: { activity: PracticeActivity; compact?: boolean }) {
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[s.activityMark, { width: compact ? 76 : 112, height: compact ? 84 : 116 }]}>
    {activity === 'phonics' ? <>
      <Text style={[s.markLetters, { fontSize: compact ? 37 : 55 }]}>at</Text>
      <View style={{ width: compact ? 35 : 49, height: 3, backgroundColor: P.gold, marginTop: -2 }}/>
      <Text style={{ fontSize: compact ? 13 : 14, letterSpacing: 2, marginTop: 7, color: P.muted }}>c · m · h</Text>
    </> : activity === 'sentences' ? <>
      <Text style={[s.markLetters, { fontSize: compact ? 22 : 30 }]}>I can</Text>
      <Text style={[s.markLetters, { fontSize: compact ? 22 : 30, marginTop: -3 }]}>read.</Text>
      <View style={{ width: compact ? 40 : 60, height: 2, backgroundColor: P.gold, marginTop: 7 }}/>
    </> : <>
      <Text style={[s.markLetters, { fontSize: compact ? 34 : 50 }]}>Aa</Text>
      <View style={{ position: 'absolute', bottom: compact ? 12 : 17, right: compact ? 10 : 15, backgroundColor: P.white, borderRadius: 20 }}><Icon name="search" size={compact ? 21 : 28} color={P.green}/></View>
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

export function PracticeScreen({ history = [], level, onClose, onComplete, speechRate, initialActivity, embedded = false, onWords, savedWordCount = 0, onActivityChange }: PracticeScreenProps) {
  const { width } = useWindowDimensions();
  const [game,setGame] = useState<Game | null>(null);
  const [layoutWidth, setLayoutWidth] = useState(0);
  const availableWidth = layoutWidth || width;
  const narrow = availableWidth < 600;
  const wide = availableWidth >= 980;
  const [activity, setActivity] = useState<PracticeActivity | null>(initialActivity ?? null);
  const [phase, setPhase] = useState<Phase>(initialActivity ? 'intro' : 'picker');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const answered = useRef(false);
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
  const completedQuestions = questionIndex + (feedback !== null ? 1 : 0);
  const wordCount = Number.isFinite(savedWordCount) ? Math.max(0, Math.floor(savedWordCount)) : 0;
  const playbackError = /^(Word help|Audio is still stopping|The microphone is still closing)/.test(voice.error) ? voice.error : '';

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; operation.current += 1; activityChanged.current?.(false); };
  }, []);
  useEffect(() => {
    activityChanged.current = onActivityChange;
    onActivityChange?.(!!game || phase !== 'picker');
  }, [game, phase, onActivityChange]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [phase, questionIndex, activity]);
  useEffect(() => {
    operation.current += 1;
    setActivity(initialActivity ?? null); setPhase(initialActivity ? 'intro' : 'picker');
    setQuestionIndex(0); setSelectedOption(null); setSelectedWords([]); setFeedback(null); setAnswers([]);
    answered.current = false; saved.current = false; advancing.current = false; setBusy(false);
  }, [level, initialActivity]);

  const say = (text: string) => { if (!advancing.current && mounted.current) void voice.speak(text, speechRate); };
  const resetQuestion = () => {
    answered.current = false; setSelectedOption(null); setSelectedWords([]); setFeedback(null);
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
    if (answered.current || !question || question.kind === 'sentences') return;
    answered.current = true; setSelectedOption(index); setFeedback(index === question.correctIndex);
  };
  const addWord = (index: number) => {
    if (answered.current || question?.kind !== 'sentences') return;
    setSelectedWords((current) => current.includes(index) || current.length >= question.wordCount ? current : [...current, index]);
  };
  const checkSentence = () => {
    if (answered.current || question?.kind !== 'sentences' || selectedWords.length !== question.wordCount) return;
    answered.current = true; setFeedback(sentenceAnswerMatches(question, selectedWords));
  };
  const nextQuestion = async () => {
    if (feedback === null || !activity || advancing.current) return;
    advancing.current = true; setBusy(true);
    const token = ++operation.current;
    await voice.stop();
    if (!mounted.current || token !== operation.current) return;
    const nextAnswers = [...answers, feedback];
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

  const hearChoices = () => {
    if (!question) return;
    if (question.kind === 'phonics') say(question.families.map((family, index) => `Family ${index + 1}: ${family.examples.join(', ')}.`).join(' '));
    else if (question.kind === 'vocabulary') say(question.options.map((option, index) => `Choice ${index + 1}: ${option}.`).join(' '));
    else say(`The words are: ${question.words.join('. ')}.`);
  };

  const collection = onWords ? <View style={[s.collection, { width: wide ? 274 : '100%', alignSelf: 'flex-start' }]}>
    <View style={[styles.between, { gap: 12 }]}><Label style={{ color: '#CDDAD0', fontSize: 13 }}>YOUR COLLECTION</Label><Icon name="book" size={23} color={P.gold}/></View>
    <Text style={{ fontFamily: F.display, fontSize: 64, lineHeight: 74, color: P.gold, marginTop: 7 }}>{wordCount}</Text>
    <Heading style={{ color: P.white, fontFamily: F.display, fontWeight: '400', fontSize: 31, lineHeight: 38 }}>Saved words</Heading>
    <Body style={{ color: '#E0E8E2', fontSize: 17, lineHeight: 27 }}>{wordCount > 0 ? 'Return to the words you found in your stories. Listen, remember, and try them again.' : 'Good words are worth keeping. Save one while you read, then revisit it here.'}</Body>
    <Button label="Open saved words" secondary icon="chevron-right" onPress={onWords} style={{ backgroundColor: P.white, borderColor: P.white, marginTop: 8, minHeight: 52 }}/>
  </View> : null;

  if (game) return <LearningGame game={game} history={history} speechRate={speechRate} level={level} close={() => setGame(null)} onComplete={onComplete}/>;
  return <View onLayout={(event) => setLayoutWidth(event.nativeEvent.layout.width)} style={{ flex: 1, backgroundColor: P.paper }}>
    {(!embedded || phase !== 'picker') && <View style={s.header}>
      <View style={[styles.between, { width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 14 }]}>
        <IconButton name={phase === 'picker' ? 'close' : 'chevron-left'} label={phase === 'picker' ? 'Close practice' : 'Back to practice activities'} onPress={() => void leave(phase !== 'picker')} disabled={busy} style={{ width: 48, height: 48, backgroundColor: 'transparent', borderColor: P.line, borderRadius: 12 }}/>
        <View style={{ flex: 1, gap: 3 }}><Label style={{ color: P.muted, fontSize: 13 }}>PRACTICE</Label><Text style={{ fontSize: 17, color: P.ink, fontWeight: '600' }}>{metadata?.title ?? 'Choose an activity'}</Text></View>
        {!narrow && <Text style={{ fontSize: 14, color: P.muted }}>{level} group</Text>}
      </View>
    </View>}

    <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: narrow ? 16 : 38, paddingTop: narrow ? 12 : 32, paddingBottom: 46 }}>
      <View style={{ width: '100%', maxWidth: phase === 'picker' ? 1120 : 740, alignSelf: 'center', gap: narrow ? 18 : 26 }}>
        {phase === 'picker' && <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 30 }}>
            <View style={{ flex: 1, gap: 15 }}>
              <Label style={{ color: P.green, fontSize: 13, letterSpacing: 2 }}>THE PRACTICE ROOM</Label>
              <Text accessibilityRole="header" style={[s.display, { fontSize: narrow ? 34 : 46, lineHeight: narrow ? 42 : 54 }]}>Choose an activity</Text>
              <Body style={{ fontSize: 18, lineHeight: 29, maxWidth: 560, color: P.muted }}>Learn a little, then play for stars.</Body>
            </View>
            {availableWidth >= 760 && <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 170, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ transform: [{ rotate: '-7deg' }], padding: 12, backgroundColor: P.white, borderWidth: 1, borderColor: P.line, borderRadius: 4 }}><Text style={{ fontFamily: F.display, fontSize: 70, lineHeight: 82, color: P.green }}>Aa</Text><View style={{ backgroundColor: P.gold, height: 3, width: 82 }}/></View>
              <Text style={{ color: P.muted, letterSpacing: 3, fontSize: 13, marginTop: 17 }}>SOUND · SENSE · STORY</Text>
            </View>}
          </View>
          <GameShelf history={history} open={id=>{voice.reset();setGame(id)}}/>
          <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'flex-start', gap: wide ? 38 : 30 }}>
            <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%' }}>
              <View style={[styles.between, { gap: 12, paddingBottom: 18, flexWrap: 'wrap' }]}><Text style={{ fontSize: 18, color: P.ink, fontWeight: '600' }}>Reading skills</Text><Text style={{ color: P.muted, fontSize: 14 }}>{level} group</Text></View>
              <View style={{ borderTopWidth: 1, borderColor: P.line }}>
                {practiceActivities.map((item) => {
                  const count = getPracticeQuestions(item.id, level).length;
                  return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.subtitle} ${count} questions. Begin activity.`}
                    onPress={() => chooseActivity(item.id)} style={({ pressed }) => [s.activityRow, { gap: narrow ? 16 : 22, backgroundColor: pressed ? P.sage : 'transparent' }]}>
                    <ActivityMark activity={item.id} compact={narrow || wide}/>
                    <View style={{ flex: 1, gap: 7 }}>
                      <Text style={{ fontSize: 13, letterSpacing: 1.5, color: P.muted }}>{item.id === 'phonics' ? 'SOUNDS' : item.id === 'sentences' ? 'SENTENCES' : 'MEANING'}</Text>
                      <Text style={[s.display, { fontSize: narrow ? 24 : 28, lineHeight: narrow ? 30 : 35 }]}>{item.title}</Text>
                      <Body style={{ fontSize: 16, lineHeight: 25, color: P.muted }}>{item.subtitle}</Body>
                      <Text style={{ fontSize: 14, lineHeight: 22, color: P.green, marginTop: 2 }}>{count} questions</Text>
                    </View>
                    {!narrow && <View style={s.rowArrow}><Icon name="chevron-right" size={23} color={P.green}/></View>}
                  </Pressable>;
                })}
              </View>
              <Text style={{ fontSize: 16, lineHeight: 26, color: P.muted, paddingTop: 20 }}>Each activity begins with an example. Take your time; you can hear the words whenever you need them.</Text>
            </View>
            {collection}
          </View>
        </>}

        {phase === 'intro' && activity && metadata && model && <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: narrow ? 20 : 27, paddingTop: 2 }}>
            <ActivityMark activity={activity} compact={narrow}/>
            <View style={{ flex: 1, gap: 10 }}><Label style={{ color: P.muted, fontSize: 13 }}>{level.toUpperCase()} GROUP · {questions.length} QUESTIONS</Label><Text accessibilityRole="header" style={[s.display, { fontSize: narrow ? 31 : 43, lineHeight: narrow ? 38 : 50 }]}>{model.title}</Text></View>
          </View>
          <View style={s.example}>
            <View style={[styles.between, { gap: 12 }]}><Label style={{ color: P.green, fontSize: 13 }}>FIRST, AN EXAMPLE</Label><IconButton name="volume" label="Hear the worked example" disabled={busy} onPress={() => say(`${model.example}. ${model.explanation}`)} style={s.audioButton}/></View>
            <Text style={[s.display, { fontSize: narrow ? 28 : 36, lineHeight: narrow ? 40 : 48 }]}>{model.example}</Text>
            <Body style={{ color: P.ink, fontSize: 18, lineHeight: 29 }}>{model.explanation}</Body>
          </View>
          <View style={{ gap: 10 }}><Text style={{ fontSize: 17, fontWeight: '600', color: P.ink }}>Now it’s your turn.</Text>
            <Body style={s.instructions}>{activity === 'sentences' ? 'Tap words to build a sentence that matches the clue. There is one extra word. Tap a word in your sentence to put it back.' : activity === 'phonics' ? 'Read or listen to the word. Choose the group with the same ending sounds and letters. You can hear each group before you choose.' : 'Read or listen to the whole sentence. Find the clues, then choose the meaning that fits.'}</Body>
          </View>
          <Button label={`Start ${questions.length} questions`} icon="chevron-right" disabled={busy} onPress={() => { voice.reset(); setPhase('questions'); }} style={{ minHeight: 54 }}/>
        </>}

        {phase === 'questions' && question && metadata && <>
          <View style={{ gap: 14 }}>
            <View style={[styles.between, { gap: 10 }]}><Text style={{ fontSize: 17, color: P.ink, fontWeight: '600' }}>Question {questionIndex + 1} <Text style={{ fontWeight: '400', color: P.muted }}>of {questions.length}</Text></Text><Text style={{ fontSize: 14, color: P.muted }}>{completedQuestions} answered</Text></View>
            <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: questions.length, now: completedQuestions }} accessibilityLabel="Questions answered" style={{ height: 4, backgroundColor: P.line, overflow: 'hidden' }}><View style={{ height: 4, backgroundColor: P.green, width: `${questions.length ? completedQuestions / questions.length * 100 : 0}%` }}/></View>
          </View>

          {question.kind === 'phonics' && <>
            <View style={s.focusWord}>
              <Label style={{ color: P.muted, fontSize: 13 }}>FIND THIS WORD’S FAMILY</Label>
              <Text style={[s.display, { fontSize: narrow ? 74 : 90, lineHeight: narrow ? 88 : 104, textAlign: 'center' }]}>{question.word}</Text>
              <View style={{ width: 48, height: 3, backgroundColor: P.gold }}/>
              <Button label="Hear the word" quiet icon="volume" disabled={busy} onPress={() => say(question.word)}/>
            </View>
            <Text accessibilityRole="header" style={[s.display, { fontSize: 27, lineHeight: 36 }]}>{question.prompt}</Text>
            <View style={{ gap: 12 }}>
              {question.families.map((family, index) => {
                const chosen = selectedOption === index;
                const right = feedback !== null && index === question.correctIndex;
                return <View key={family.ending} style={[s.choice, { borderColor: right ? P.green : chosen ? P.gold : P.line, backgroundColor: right ? P.sage : chosen ? P.warm : P.white }]}>
                  <Pressable accessibilityRole="radio" accessibilityLabel={`${family.ending} family: ${family.examples.join(' and ')}`} accessibilityState={{ checked: chosen, disabled: feedback !== null || busy }} disabled={feedback !== null || busy} onPress={() => chooseAnswer(index)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, padding: narrow ? 16 : 20, minHeight: 92 }}>
                    <View style={{ width: narrow ? 50 : 66, alignItems: 'center' }}><Text style={[s.display, { fontSize: 29 }]}>{family.ending}</Text></View>
                    <View style={{ flex: 1, gap: 4 }}><Text style={{ fontSize: 19, lineHeight: 28, color: P.ink }}>{family.examples.join(' · ')}</Text>{right && <Text style={{ color: P.green, fontSize: 14 }}>Same word family</Text>}</View>
                    {right && !narrow && <Icon name="check" size={22} color={P.green}/>}
                  </Pressable>
                  <IconButton name="volume" label={`Hear ${family.examples.join(' and ')}`} disabled={busy} onPress={() => say(family.examples.join('. '))} style={[s.audioButton, { marginRight: 10 }]}/>
                </View>;
              })}
            </View>
          </>}

          {question.kind === 'sentences' && <>
            <View style={s.example}><View style={[styles.between, { gap: 12 }]}><Label style={{ color: P.green, fontSize: 13 }}>YOUR SENTENCE CLUE</Label><IconButton name="volume" label="Hear the sentence clue" disabled={busy} onPress={() => say(question.prompt)} style={s.audioButton}/></View><Text accessibilityRole="header" style={[s.display, { fontSize: narrow ? 27 : 33, lineHeight: narrow ? 38 : 44 }]}>{question.prompt}</Text></View>
            <View style={{ gap: 13 }}>
              <View style={[styles.between, { gap: 10 }]}><Text style={{ fontSize: 17, fontWeight: '600', color: P.ink }}>Your sentence</Text><Text style={{ fontSize: 14, color: P.muted }}>{selectedWords.length} of {question.wordCount} words</Text></View>
              <View style={{ minHeight: 126, borderRadius: 12, padding: 17, borderWidth: 1, borderColor: feedback === null ? '#AEBDB1' : feedback ? P.green : P.gold, borderStyle: feedback === null ? 'dashed' : 'solid', backgroundColor: P.white, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', gap: 9 }}>
                {selectedWords.length === 0 ? <Text style={{ fontSize: 18, lineHeight: 28, color: P.muted, alignSelf: 'center' }}>Tap a word below to begin.</Text> : selectedWords.map((index, position) => <Pressable key={`${question.id}-${index}`} accessibilityRole="button" accessibilityLabel={`${question.words[index]}, word ${position + 1}. Tap to put it back.`} accessibilityState={{ disabled: feedback !== null }} disabled={feedback !== null} onPress={() => setSelectedWords((current) => current.filter((item) => item !== index))} style={({ pressed }) => [s.wordToken, { backgroundColor: P.sage, borderColor: '#C2D0C3', opacity: pressed ? .7 : 1 }]}><Text style={s.tokenText}>{question.words[index]}</Text></Pressable>)}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 }}>
                <Button quiet label="Hear my sentence" icon="volume" disabled={selectedWords.length === 0 || busy} onPress={() => say(selectedWords.map((index) => question.words[index]).join(' '))} style={{ paddingHorizontal: 4 }}/>
                <Button quiet label="Start again" icon="refresh" disabled={selectedWords.length === 0 || feedback !== null || busy} onPress={() => setSelectedWords([])} style={{ paddingHorizontal: 4 }}/>
              </View>
            </View>
            <View style={{ gap: 13 }}>
              <View style={styles.between}><Text style={{ fontSize: 17, fontWeight: '600', color: P.ink }}>Choose your words</Text><IconButton name="volume" label="Hear all available words" disabled={busy} onPress={hearChoices} style={s.audioButton}/></View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{question.words.map((word, index) => {
                const used = selectedWords.includes(index);
                const disabled = used || feedback !== null || selectedWords.length >= question.wordCount || busy;
                return <Pressable key={`${question.id}-bank-${index}`} accessibilityRole="button" accessibilityLabel={`${word}${used ? ', already in your sentence' : ', add to your sentence'}`} accessibilityState={{ disabled }} disabled={disabled} onPress={() => addWord(index)} style={({ pressed }) => [s.wordToken, { opacity: used ? .35 : pressed ? .7 : 1, backgroundColor: P.white, borderColor: P.line }]}><Text style={s.tokenText}>{word}</Text></Pressable>;
              })}</View>
              <Text style={{ fontSize: 16, lineHeight: 25, color: P.muted }}>One word is extra. You will not need it.</Text>
            </View>
            {feedback === null && <Button label="Check my sentence" disabled={selectedWords.length !== question.wordCount || busy} onPress={checkSentence} style={{ minHeight: 54 }}/>}
          </>}

          {question.kind === 'vocabulary' && <>
            <View style={s.example}>
              <View style={[styles.between, { gap: 12 }]}><Label style={{ color: P.green, fontSize: 13 }}>READ FOR CLUES</Label><IconButton name="volume" label="Hear the sentence and question" disabled={busy} onPress={() => say(spokenQuestion(question))} style={s.audioButton}/></View>
              <Text style={[s.display, { fontSize: narrow ? 28 : 34, lineHeight: narrow ? 40 : 47 }]}>{question.context}</Text>
            </View>
            <View style={{ gap: 8 }}><Text accessibilityRole="header" style={[s.display, { fontSize: 27, lineHeight: 36 }]}>{question.prompt}</Text><Button label="Hear the choices" quiet icon="volume" disabled={busy} onPress={hearChoices} style={{ alignSelf: 'flex-start', paddingLeft: 0 }}/></View>
            <View style={{ gap: 12 }}>{question.options.map((option, index) => {
              const chosen = selectedOption === index;
              const right = feedback !== null && index === question.correctIndex;
              return <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: chosen, disabled: feedback !== null || busy }} accessibilityLabel={option} disabled={feedback !== null || busy} onPress={() => chooseAnswer(index)} style={({ pressed }) => [s.choice, { padding: 20, minHeight: 78, gap: 16, borderColor: right ? P.green : chosen ? P.gold : P.line, backgroundColor: right ? P.sage : chosen ? P.warm : P.white, opacity: pressed ? .8 : 1 }]}>
                <View style={{ width: 30, height: 30, borderRadius: 16, borderWidth: 1, borderColor: right ? P.green : '#AEBDB1', alignItems: 'center', justifyContent: 'center' }}>{right ? <Icon name="check" size={18} color={P.green}/> : <Text style={{ color: P.muted, fontWeight: '600', fontSize: 14 }}>{String.fromCharCode(65 + index)}</Text>}</View>
                <Text style={{ flex: 1, fontSize: 19, lineHeight: 28, color: P.ink }}>{option}</Text>
              </Pressable>;
            })}</View>
          </>}

          {feedback !== null && <View onLayout={(event) => scroll.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - 18), animated: false })} style={s.feedback}>
            <View accessibilityLiveRegion="polite" style={[styles.row, { gap: 12 }]}><View style={s.feedbackIcon}><Icon name={feedback ? 'check' : 'book'} color={P.green} size={23}/></View><Text accessibilityRole="header" style={[s.display, { fontSize: 27, lineHeight: 35, flex: 1 }]}>{feedback ? 'You worked it out.' : 'Let’s look at the clue.'}</Text></View>
            {(question.kind === 'sentences' || !feedback) && <View style={{ gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: P.line }}><Label style={{ color: P.muted, fontSize: 13 }}>{question.kind === 'sentences' ? 'A SENTENCE THAT MATCHES' : 'CORRECT ANSWER'}</Label><Text style={{ fontSize: 22, lineHeight: 33, color: P.ink }}>{answerText(question)}</Text></View>}
            <Body style={{ color: P.ink, fontSize: 18, lineHeight: 29 }}>{question.explanation}</Body>
            <Button label="Hear the explanation" quiet icon="volume" disabled={busy} onPress={() => say(`${answerText(question)}. ${question.explanation}`)} style={{ alignSelf: 'flex-start', paddingLeft: 0 }}/>
            <Button label={questionIndex + 1 === questions.length ? 'See my practice' : 'Next question'} icon="chevron-right" onPress={() => void nextQuestion()} disabled={busy} style={{ minHeight: 54 }}/>
          </View>}
        </>}

        {phase === 'complete' && activity && metadata && <>
          <View style={{ gap: 14, paddingTop: 8 }}><Label style={{ color: P.green, fontSize: 13, letterSpacing: 2 }}>PRACTICE COMPLETE</Label><Text accessibilityRole="header" style={[s.display, { fontSize: narrow ? 40 : 52, lineHeight: narrow ? 48 : 60 }]}>Another good{`\n`}moment of practice.</Text><Body style={{ fontSize: 18, lineHeight: 29, color: P.muted }}>You finished {metadata.title.toLowerCase()} and explored every explanation.</Body></View>
          <View style={{ backgroundColor: P.green, borderRadius: 16, padding: narrow ? 25 : 32, gap: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 22, flexWrap: 'wrap' }}><Text style={{ fontFamily: F.display, color: P.gold, fontSize: 70, lineHeight: 82 }}>{completedCorrect}<Text style={{ color: '#CBDAD0', fontSize: 34 }}> / {questions.length}</Text></Text><View style={{ paddingBottom: 12, flex: 1, minWidth: 150 }}><Text style={{ fontSize: 19, lineHeight: 29, color: P.white }}>Correct on{`\n`}your first try</Text></View></View>
            <View style={{ height: 1, backgroundColor: '#416256' }}/>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{answers.map((correct, index) => <View key={index} accessible accessibilityLabel={`Question ${index + 1}: ${correct ? 'correct on first try' : 'answer reviewed'}`} style={{ minWidth: 47, alignItems: 'center', gap: 9 }}><Text style={{ color: '#D4E1D7', fontSize: 13 }}>{index + 1}</Text><View style={{ height: 42, width: 42, borderRadius: 21, backgroundColor: correct ? P.white : '#36594C', alignItems: 'center', justifyContent: 'center' }}><Icon name={correct ? 'check' : 'book'} size={20} color={correct ? P.green : P.gold}/></View></View>)}</View>
            <Text style={{ fontSize: 16, lineHeight: 26, color: '#E0E8E2' }}>Learning from a clue is part of practice, too.</Text>
          </View>
          <Button label="Choose another activity" icon="chevron-right" onPress={() => void leave(true)} disabled={busy} style={{ minHeight: 54 }}/>
          <View style={{ flexDirection: narrow ? 'column' : 'row', gap: 12 }}><Button secondary label="Try these questions again" icon="refresh" onPress={() => chooseActivity(activity)} disabled={busy} style={{ flex: 1 }}/><Button quiet label="Back to reading" onPress={() => void leave(false)} disabled={busy} style={{ flex: 1 }}/></View>
        </>}
        {playbackError !== '' && <Text accessibilityLiveRegion="polite" style={{ fontSize: 16, lineHeight: 26, color: P.ink }}>{playbackError} You can keep practicing without audio.</Text>}
      </View>
    </ScrollView>
    {voice.speaking && <View style={{ backgroundColor: P.white, borderTopWidth: 1, borderColor: P.line, paddingHorizontal: narrow ? 16 : 38, paddingVertical: 11 }}><View accessibilityLiveRegion="polite" style={[styles.between, { maxWidth: 740, width: '100%', alignSelf: 'center', gap: 14 }]}><View style={[styles.row, { gap: 11, flex: 1 }]}><Icon name="volume" color={P.green} size={21}/><Text style={{ fontSize: 16, lineHeight: 25, color: P.green, flex: 1 }}>Voice help is playing</Text></View><Button quiet label="Stop" icon="pause" onPress={() => void voice.stop()} style={{ minHeight: 48, paddingHorizontal: 13 }}/></View></View>}
  </View>;
}

const s = StyleSheet.create({
  display: { fontFamily: F.display, fontWeight: '400', color: P.ink, letterSpacing: -.5 },
  header: { backgroundColor: P.paper, borderBottomWidth: 1, borderColor: P.line, paddingHorizontal: 22, paddingVertical: 13 },
  activityMark: { backgroundColor: P.white, borderWidth: 1, borderColor: P.line, borderRadius: 6, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  markLetters: { fontFamily: F.display, color: P.green, letterSpacing: -1 },
  activityRow: { minHeight: 124, paddingVertical: 16, borderBottomWidth: 1, borderColor: P.line, flexDirection: 'row', alignItems: 'center' },
  rowArrow: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: P.line, alignItems: 'center', justifyContent: 'center' },
  collection: { backgroundColor: P.green, borderRadius: 16, padding: 26, gap: 14 },
  example: { padding: 25, backgroundColor: P.white, borderTopWidth: 1, borderBottomWidth: 1, borderColor: P.line, gap: 19 },
  audioButton: { borderRadius: 24, backgroundColor: P.white, borderColor: P.line, width: 48, height: 48 },
  instructions: { fontSize: 18, lineHeight: 29, color: P.muted },
  focusWord: { paddingHorizontal: 22, paddingVertical: 23, alignItems: 'center', backgroundColor: P.white, borderTopWidth: 1, borderBottomWidth: 1, borderColor: P.line, gap: 10 },
  choice: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  wordToken: { paddingHorizontal: 17, paddingVertical: 13, minHeight: 54, borderRadius: 8, borderWidth: 1, borderBottomWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tokenText: { fontSize: 21, lineHeight: 28, color: P.ink },
  feedback: { paddingTop: 25, borderTopWidth: 2, borderColor: P.gold, gap: 18, marginTop: 8 },
  feedbackIcon: { width: 43, height: 43, borderRadius: 22, backgroundColor: P.sage, alignItems: 'center', justifyContent: 'center' },
});
