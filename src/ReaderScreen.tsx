import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import type { Story, Settings, Session, Vocabulary, ReadingComfort } from './types';
import { alignReading, normalize } from './reading-engine';
import { useReadingVoice } from './useReadingVoice';
import { Icon, StoryArt, SproutBuddy } from './Artwork';
import { readingSentences, readingStep, pagePosition, sentenceAt } from './reading-flow';
import { F } from './ui';
import { ReadingComfortSheet, readerFontFamily, readerPalette } from './ReadingComfortSheet';

type Props = {
  story: Story; readerId: string; settings: Settings; saveError: boolean; initialPage: number; initialSentence?: number; initialSeconds: number; paused: boolean;
  onExit: () => void; onBookmark: (page: number, seconds: number, sentence: number) => void; onFinish: (session: Session) => void;
  onWord: (word: Vocabulary, story: Story, curated: boolean) => void; onParent: () => void;
  onComfortChange: (patch: ReadingComfort) => void;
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
  const color = primary ? palette.surface : palette.accent;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: variant === 'plain' ? 10 : 18, paddingVertical: 9, borderRadius: 12, borderWidth: variant === 'secondary' ? 1 : 0, borderColor: palette.line, backgroundColor: primary ? palette.accent : 'transparent', opacity: disabled ? .35 : pressed ? .65 : 1 }, style]}>
    {icon && <Icon name={icon} size={small ? 19 : 21} color={color}/>}
    {label && <Text style={{ fontFamily: F.ui, fontSize: small ? 14 : 16, lineHeight: small ? 20 : 23, fontWeight: '600', textAlign: 'center', flexShrink: 1, color }}>{label}</Text>}
    {trailingIcon && <Icon name={trailingIcon} size={small ? 18 : 20} color={color}/>}
  </Pressable>;
}

export function ReaderScreen({ story, readerId, settings, saveError, initialPage, initialSentence = 0, initialSeconds, paused, onExit, onBookmark, onFinish, onWord, onParent, onComfortChange }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const palette = readerPalette(settings.theme);
  const fontFamily = readerFontFamily(settings.font);
  const [page, setPage] = useState(Math.max(0, Math.min(story.paragraphs.length - 1, initialPage)));
  const [mode, setMode] = useState<'reading' | 'quiz' | 'result'>('reading');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(Math.max(0, Math.min(86400, initialSeconds)));
  const [active, setActive] = useState(() => Platform.OS === 'web' && typeof document !== 'undefined' ? !document.hidden : AppState.currentState !== 'background');
  const [busy, setBusy] = useState(false);
  const [takingBreak, setTakingBreak] = useState(false);
  const [comfortOpen, setComfortOpen] = useState(false);
  const [sentenceIndex, setSentenceIndex] = useState(initialSentence);
  const [dismissedError, setDismissedError] = useState('');
  const [audioAttempted, setAudioAttempted] = useState(false);
  const voice = useReadingVoice(`${story.id}:${page}:${mode}:${questionIndex}:${settings.sentenceFocus ? sentenceIndex : 'page'}`);
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const usedListening = useRef(false);
  const saved = useRef(false);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const pageText = (story.paragraphs[page] ?? '').trim();
  const pages = useMemo(() => story.paragraphs.map(readingSentences), [story.paragraphs]);
  const sentences = pages[page];
  const focusedIndex = Math.min(sentenceIndex, sentences.length - 1);
  const focus = !!settings.sentenceFocus;
  const previous = readingStep(pages, page, focusedIndex, focus, -1);
  const nextStep = readingStep(pages, page, focusedIndex, focus, 1);
  const readingText = settings.sentenceFocus ? sentences[focusedIndex] : pageText;
  const words = useMemo(() => [...readingText.matchAll(/\S+/gu)].map(word => ({ text: word[0], start: word.index ?? 0, end: (word.index ?? 0) + word[0].length })), [readingText]);
  const alignment = useMemo(() => alignReading(readingText, voice.transcript), [readingText, voice.transcript]);
  const matched = new Set(alignment.matchedIndices);
  const correct = answers.reduce((sum, a, i) => sum + (a === story.questions[i].correctIndex ? 1 : 0), 0);
  const suspended = paused || comfortOpen || takingBreak || !active;
  const showError = voice.error !== '' && voice.error !== dismissedError && (settings.voiceEnabled || audioAttempted);
  const progress = mode === 'reading' ? pagePosition(page, story.paragraphs.length, focusedIndex, sentences.length, focus) : 1;
  const compact = width < 600;
  const spread = width >= 980;
  const wideToolbar = width >= 920 && fontScale < 1.25;
  const short = height < 650;
  const showArt = page === 0 && (!focus || focusedIndex === 0);
  const showSpread = spread && showArt;
  const quizSize = Math.max(18, Math.min(28, settings.textSize - 5));
  const quizLine = Math.round(quizSize * Math.min(1.85, settings.lineSpacing ?? 1.7));
  const gutter = compact ? 18 : 36;
  const contentWidth = Math.min(width - gutter * 2, 1040);
  const artWidth = spread ? 340 : Math.min(contentWidth, 680);
  const artHeight = spread ? Math.round(artWidth * .66) : compact ? Math.min(short ? 104 : 155, Math.round(artWidth * .45)) : 215;
  const stageProgress = mode === 'quiz' ? (questionIndex + (selected !== null ? 1 : 0)) / story.questions.length : progress;

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (mode === 'reading') onBookmark(page, seconds, focusedIndex); }, [page, focusedIndex, Math.floor(seconds / 5), mode, suspended]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [page, focusedIndex, mode, questionIndex, focus]);

  useEffect(() => { setDismissedError(''); setAudioAttempted(false); }, [readingText]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => setActive(state === 'active'));
    const visibility = () => setActive(!document.hidden);
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility);
    return () => { sub.remove(); if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (mode !== 'reading' || suspended || voice.speaking || busy) return;
    const timer = setInterval(() => setSeconds(value => Math.min(86400, value + 1)), 1000);
    return () => clearInterval(timer);
  }, [mode, suspended, voice.speaking, busy]);
  useEffect(() => { if (suspended) void voice.stop(); }, [suspended, voice.stop]);
  useEffect(() => { if (voice.status === 'listening') usedListening.current = true; }, [voice.status]);

  const transition = async (action: () => void) => {
    if (busyRef.current || !mounted.current) return;
    busyRef.current = true; setBusy(true);
    try { await voice.stop(); if (mounted.current) action(); }
    finally { if (mounted.current) { busyRef.current = false; setBusy(false); } }
  };
  const move = (step: ReturnType<typeof readingStep>) => transition(() => {
    if (step.disabled) return;
    voice.reset();
    if (step.quiz) {
      onBookmark(page, seconds, focusedIndex);
      setMode('quiz');
    } else {
      setPage(step.page);
      setSentenceIndex(step.sentence);
    }
  });
  const exit = () => transition(() => { voice.reset(); if (mode !== 'result') onBookmark(page, seconds, focusedIndex); onExit(); });
  const wordHelp = (token: string, start: number) => transition(() => {
    const word = normalize(token);
    const found = story.vocabulary.find(value => normalize(value.word) === word);
    onWord(found ?? { word: token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), definition: 'Listen to the word, then try saying it in the sentence.', hint: focus ? readingText : sentenceAt(pageText, sentences, start) }, story, !!found);
  });
  const nextQuestion = () => {
    if (selected === null) return;
    return transition(() => {
      const next = [...answers, selected]; setAnswers(next); setSelected(null);
      if (questionIndex < story.questions.length - 1) setQuestionIndex(value => value + 1);
      else {
        setMode('result');
        if (!saved.current) {
          saved.current = true;
          onFinish({ id: `lesson-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, readerId, storyId: story.id, completedAt: new Date().toISOString(), seconds,
            correct: next.reduce((sum, answer, i) => sum + (answer === story.questions[i].correctIndex ? 1 : 0), 0), total: story.questions.length, answers: next, usedListening: usedListening.current });
        }
      }
    });
  };
  const hearText = () => { setAudioAttempted(true); setDismissedError(''); if (voice.speaking) void voice.stop(); else void voice.speak(readingText, settings.speechRate); };
  const listen = () => {
    setAudioAttempted(true); setDismissedError('');
    if (!settings.voiceEnabled) onParent();
    else if (voice.status === 'listening') void voice.stop();
    else void voice.start();
  };
  const takeBreak = () => { setTakingBreak(true); void transition(() => onBookmark(page, seconds, focusedIndex)); };

  return <View style={{ flex: 1, backgroundColor: palette.canvas }}>
    <View style={{ backgroundColor: palette.surface, paddingHorizontal: compact ? 12 : 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 2 : 10, maxWidth: 1100, width: '100%', alignSelf: 'center', paddingVertical: compact ? 5 : 10 }}>
        <ReaderControl icon="chevron-left" accessibilityLabel={mode === 'result' ? 'Close results' : saveError ? 'Close story' : 'Save my place and close'} disabled={busy} palette={palette} onPress={() => void exit()} style={{ width: 44, minHeight: 44, paddingHorizontal: 0 }}/>
        <View style={{ flex: 1, paddingHorizontal: 5, gap: 4 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 22, fontWeight: '600', color: palette.ink }}>{story.title}</Text>
          <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 18, color: palette.muted }}>{mode === 'reading' ? `Page ${page + 1} of ${story.paragraphs.length}` : mode === 'quiz' ? `Story question ${questionIndex + 1} of ${story.questions.length}` : 'Story complete'}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Make reading comfortable" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => { setComfortOpen(true); void voice.stop(); }} style={({ pressed }) => ({ width: 44, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', opacity: busy ? .35 : pressed ? .65 : 1 })}>
          <Text style={{ fontFamily: F.display, fontSize: 24, color: palette.accent }}>Aa</Text>
        </Pressable>
        <ReaderControl icon="parent" accessibilityLabel="Open parent area" palette={palette} onPress={onParent} style={{ width: 44, minHeight: 44, paddingHorizontal: 0 }}/>
      </View>
    </View>
    {saveError && <Text accessibilityRole="alert" style={{ backgroundColor: palette.notice, color: palette.noticeInk, padding: 10, textAlign: 'center' }}>Progress may not save. Ask a grown-up for help.</Text>}
    <View accessibilityRole="progressbar" accessibilityLabel={mode === 'quiz' ? 'Story question progress' : 'Story page progress'} accessibilityValue={{ min: 0, max: 100, now: Math.round(stageProgress * 100), text: mode === 'reading' ? `Page ${page + 1} of ${story.paragraphs.length}` + (focus ? `, sentence ${focusedIndex + 1} of ${sentences.length}` : '') : mode === 'quiz' ? `${questionIndex + (selected !== null ? 1 : 0)} of ${story.questions.length} questions answered` : 'Story complete' }} style={{ height: 3, backgroundColor: palette.line }}>
      <View style={{ height: 3, width: `${stageProgress * 100}%`, backgroundColor: palette.accent }}/>
    </View>

    <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: gutter, paddingTop: compact ? 14 : 32, paddingBottom: compact ? 22 : 36 }}>
      <View style={{ width: '100%', maxWidth: 1040, alignSelf: 'center', flexGrow: 1 }}>
        {mode === 'reading' && <>
          {takingBreak ? <View style={{ flex: 1, minHeight: 340, justifyContent: 'center', alignItems: 'center', paddingVertical: 26, gap: 20 }}>
            <SproutBuddy size={140}/>
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: compact ? 32 : 40, lineHeight: compact ? 41 : 50, letterSpacing: -.6, color: palette.ink, textAlign: 'center' }}>A little pause is welcome.</Text>
            <Text style={{ fontFamily: F.ui, fontSize: 18, lineHeight: 28, color: palette.muted, textAlign: 'center', maxWidth: 430 }}>Take a breath, stretch, or come back when you’re ready.</Text>
            <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted, textAlign: 'center', maxWidth: 430 }}>The practice timer is paused. Listening stays off until you choose it.</Text>
          </View> : <>
            <View style={{ flexDirection: showSpread ? 'row' : 'column', gap: showSpread ? 48 : compact ? 12 : 18, width: '100%', maxWidth: showSpread ? 1040 : 680, alignSelf: 'center' }}>
              {showArt && <View style={{ width: spread ? artWidth : '100%', gap: compact ? 10 : 18 }}>
                <View style={{ width: '100%', height: artHeight, borderRadius: 16, overflow: 'hidden', backgroundColor: story.themeColor }}>
                  <StoryArt id={story.id} width={artWidth} height={artHeight}/>
                </View>
                {!compact && <View style={{ gap: 10 }}>
                  <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 20, letterSpacing: 1.1, color: palette.muted }}>{story.category.toUpperCase()}</Text>
                  <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 40, lineHeight: 48, letterSpacing: -.7, color: palette.ink }}>{story.title}</Text>
                  <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted }}>{story.subtitle}</Text>
                </View>}
              </View>}
              <View style={{ flex: showSpread ? 1 : undefined, paddingTop: showSpread ? 8 : 0 }}>
                {focus && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 22, fontWeight: '600', color: palette.accent, marginBottom: 10 }}>
                  Sentence {focusedIndex + 1} of {sentences.length}
                </Text>}
                <Text style={{ fontSize: settings.textSize, lineHeight: settings.textSize * (settings.lineSpacing ?? 1.7), color: palette.ink, fontFamily, letterSpacing: settings.letterSpacing ?? .2 }}>
                  {words.map((word, i) => {
                    if (!normalize(word.text)) return <Text key={i}>{word.text}{i === words.length - 1 ? '' : ' '}</Text>;
                    const narrated = voice.speaking && voice.spokenCharIndex !== null && voice.spokenCharIndex >= word.start && voice.spokenCharIndex < word.end;
                    const recognized = !voice.speaking && matched.has(i);
                    return <Text key={`${page}:${focusedIndex}:${i}`} accessibilityRole="button" accessibilityLabel={`Word help for ${word.text}`} onPress={() => { if (!busy) void wordHelp(word.text, word.start); }}
                      style={{ backgroundColor: narrated ? palette.spoken : recognized ? palette.matched : 'transparent', color: narrated ? palette.spokenInk : recognized ? palette.matchText : palette.ink }}>{word.text}{i === words.length - 1 ? '' : ' '}</Text>;
                  })}
                </Text>
                <View style={{ marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderColor: palette.line, gap: 13 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                    <Icon name={voice.status === 'listening' ? 'mic' : voice.speaking ? 'volume' : 'book'} color={palette.accent} size={18}/>
                    <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: palette.muted, flex: 1 }}>{voice.status === 'listening' ? 'I’m listening. Take your time.' : voice.speaking ? 'Listen, then give it a try.' : 'Tap any word for a little help.'}</Text>
                    <Text accessibilityLabel={`${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds of reading practice`} style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 20, color: palette.muted }}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</Text>
                  </View>
                  {!settings.voiceEnabled && <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted }}>Read on your own, or ask a grown-up to turn on listening.</Text>}
                </View>
              </View>
            </View>
            {(showError || voice.transcript !== '') && <View style={{ width: '100%', maxWidth: 680, alignSelf: 'center', marginTop: 28, gap: 26 }}>
              {showError && <View style={{ padding: 22, borderRadius: 14, backgroundColor: palette.notice, gap: 14 }}>
                <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.noticeInk }}>{voice.error}</Text>
                <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, fontWeight: '600', color: palette.noticeInk }}>You can try again, hear the words, or keep reading at your own pace.</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                  {settings.voiceEnabled && voice.supported && <ReaderControl label="Try listening again" icon="mic" palette={palette} small disabled={busy || voice.status === 'requesting'} onPress={() => { setDismissedError(''); setAudioAttempted(true); void voice.start(); }} style={{ paddingHorizontal: 0, marginRight: 14 }}/>}
                  <ReaderControl label="Hear it first" icon="volume" palette={palette} small disabled={busy} onPress={() => { setAudioAttempted(true); void voice.speak(readingText, settings.speechRate); }} style={{ paddingHorizontal: 0, marginRight: 14 }}/>
                  <ReaderControl label="Keep reading myself" palette={palette} small disabled={busy} onPress={() => { setDismissedError(voice.error); void voice.stop(); }} style={{ paddingHorizontal: 0 }}/>
                </View>
              </View>}
              {voice.transcript !== '' && <View style={{ paddingTop: 23, borderTopWidth: 1, borderColor: palette.line, gap: 11 }}>
                <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, fontWeight: '600', color: palette.accent }}>What the listener heard</Text>
                <Text style={{ fontFamily: F.ui, fontSize: 17, lineHeight: 27, color: palette.ink }}>{voice.transcript}</Text>
                <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted }}>Word tracking can miss words or hear them differently. Keep practicing at your own pace.</Text>
              </View>}
            </View>}
          </>}
        </>}

        {mode === 'quiz' && <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 17 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, letterSpacing: 1.1, color: palette.muted }}>LET’S THINK ABOUT IT</Text>
            <ReaderControl icon="volume" accessibilityLabel="Hear this question and choices" palette={palette} onPress={() => void voice.speak([story.questions[questionIndex].question, ...story.questions[questionIndex].options.map((option, i) => `${String.fromCharCode(65 + i)}. ${option}`)].join(' '), settings.speechRate)} style={{ paddingHorizontal: 0, width: 48 }}/>
          </View>
          <Text accessibilityRole="header" style={{ fontFamily, fontSize: compact ? Math.max(24, quizSize) : 32, lineHeight: compact ? Math.max(32, quizSize * 1.3) : 42, letterSpacing: -.45, color: palette.ink }}>{story.questions[questionIndex].question}</Text>
          <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted, marginTop: 8, marginBottom: 16 }}>Choose the answer that fits the story.</Text>
          <View style={{ borderWidth: 1, borderColor: palette.line, borderRadius: 16, overflow: 'hidden', backgroundColor: palette.surface }}>
            {story.questions[questionIndex].options.map((option, i) => {
              const correctChoice = story.questions[questionIndex].correctIndex === i;
              const chosen = selected === i;
              return <Pressable key={i} accessibilityRole="radio" accessibilityLabel={option + (selected !== null && correctChoice ? ", correct answer" : chosen ? ", your answer" : "")} accessibilityState={{ checked: chosen, disabled: selected !== null || busy }} disabled={selected !== null || busy} onPress={() => setSelected(i)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingHorizontal: compact ? 14 : 21, paddingVertical: 14, borderTopWidth: i === 0 ? 0 : 1, borderColor: palette.line, backgroundColor: selected !== null && correctChoice ? palette.soft : pressed ? palette.canvas : palette.surface })}>
                <View style={{ height: 31, width: 31, borderRadius: 16, borderWidth: 1, borderColor: chosen ? palette.accent : palette.line, backgroundColor: selected !== null && correctChoice ? palette.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {selected !== null && correctChoice ? <Icon name="check" size={17} color={palette.surface}/> : <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, color: palette.muted }}>{String.fromCharCode(65 + i)}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>{option}</Text>
                  {selected !== null && (chosen || correctChoice) && <Text style={{ fontSize: 14, fontWeight: '600', color: palette.accent }}>{correctChoice ? 'Correct answer' : 'Your answer'}</Text>}
                </View>
              </Pressable>;
            })}
          </View>
          {selected !== null && <View accessibilityLiveRegion="polite"
            onLayout={event => scroll.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - 12), animated: false })}
            style={{ marginTop: 20, gap: 12, padding: 16, borderRadius: 16, backgroundColor: palette.soft }}>
            <Text style={{ fontFamily: F.display, fontSize: 25, lineHeight: 33, color: palette.ink }}>{selected === story.questions[questionIndex].correctIndex ? 'You found it.' : 'Let’s look back together.'}</Text>
            {selected !== story.questions[questionIndex].correctIndex && <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>The answer is {story.questions[questionIndex].options[story.questions[questionIndex].correctIndex]}</Text>}
            <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>{story.questions[questionIndex].explanation}</Text>
            <View style={{ borderLeftWidth: 2, borderColor: palette.accent, paddingLeft: 22, marginTop: 3, gap: 9 }}>
              <Text style={{ fontFamily, fontSize: quizSize, lineHeight: quizLine, color: palette.ink }}>“{story.questions[questionIndex].evidence}”</Text>
              <ReaderControl label="Hear this story clue" icon="volume" small palette={palette} onPress={() => void voice.speak(story.questions[questionIndex].evidence, settings.speechRate)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}/>
            </View>
          </View>}
          {voice.error !== '' && <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.muted, marginTop: 22 }}>{voice.error}</Text>}
        </View>}

        {mode === 'result' && <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', alignItems: 'center', paddingTop: 8 }}>
          <SproutBuddy size={140}/>
          <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, letterSpacing: 1.2, color: palette.muted, marginTop: 18 }}>ONE STORY. ONE NEW LEAF.</Text>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: compact ? 35 : 43, lineHeight: compact ? 45 : 54, letterSpacing: -.6, color: palette.ink, textAlign: 'center', marginTop: 13 }}>A story well read.</Text>
          <Text style={{ fontFamily: F.ui, fontSize: 18, lineHeight: 28, textAlign: 'center', maxWidth: 460, color: palette.muted, marginTop: 16 }}>You finished {story.title} and answered {correct} of {story.questions.length} questions correctly.</Text>
          <View style={{ flexDirection: 'row', width: '100%', maxWidth: 440, marginTop: 30, paddingVertical: 22, borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.line }}>
            <View style={{ flex: 1, alignItems: 'center', gap: 7, borderRightWidth: 1, borderColor: palette.line }}><Text style={{ fontFamily: F.display, fontSize: 32, lineHeight: 39, color: palette.accent }}>1</Text><Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: palette.muted }}>Story finished</Text></View>
            <View style={{ flex: 1, alignItems: 'center', gap: 7 }}><Text style={{ fontFamily: F.display, fontSize: 32, lineHeight: 39, color: palette.accent }}>{correct}/{story.questions.length}</Text><Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: palette.muted }}>Story questions</Text></View>
          </View>
          <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 26, textAlign: 'center', color: palette.muted, marginTop: 24 }}>A little practice is something to be proud of.</Text>
          {story.vocabulary.length > 0 && <View style={{ width: '100%', marginTop: 38 }}>
            <Text style={{ fontFamily: F.display, fontSize: 25, lineHeight: 33, color: palette.ink, marginBottom: 16 }}>Words to take with you</Text>
            {story.vocabulary.map(word => <Pressable key={word.word} accessibilityRole="button" accessibilityLabel={`Hear and explore ${word.word}`} onPress={() => onWord(word, story, true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 60, paddingVertical: 16, borderTopWidth: 1, borderColor: palette.line, opacity: pressed ? .65 : 1 })}>
              <Text style={{ fontFamily: F.display, fontSize: 22, lineHeight: 29, color: palette.ink }}>{word.word}</Text><Icon name="chevron-right" size={18} color={palette.accent}/>
            </Pressable>)}
          </View>}
        </View>}
      </View>
    </ScrollView>

    <View style={{ backgroundColor: palette.surface, borderTopWidth: 1, borderColor: palette.line, paddingHorizontal: compact ? 12 : 28, paddingTop: 9, paddingBottom: 9 }}>
      <View style={{ width: '100%', maxWidth: 1040, alignSelf: 'center' }}>
        {mode === 'reading' && (takingBreak
          ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: palette.muted, flex: 1 }}>{saveError ? 'Reading paused.' : 'Your place is saved.'}</Text>
            <ReaderControl label="Resume reading" icon="play" variant="primary" disabled={busy} palette={palette} onPress={() => setTakingBreak(false)}/>
          </View>
          : <View style={{ flexDirection: wideToolbar ? 'row' : 'column', alignItems: wideToolbar ? 'center' : 'stretch', gap: wideToolbar ? 22 : 8 }}>
            <View style={{ flexDirection: 'row', gap: 10, flex: wideToolbar ? 1 : undefined }}>
              <ReaderControl label={voice.status === 'requesting' ? 'Getting ready…' : voice.status === 'listening' ? 'Stop listening' : settings.voiceEnabled ? 'Listen to me' : 'Ask a grown-up'} accessibilityLabel={voice.status === 'requesting' ? 'Getting ready' : voice.status === 'listening' ? 'Stop listening' : settings.voiceEnabled ? 'Listen as I read' : 'Ask a grown-up to turn on listening'} icon={voice.status === 'listening' ? 'pause' : 'mic'} variant="secondary" small={compact} palette={palette} disabled={voice.status === 'requesting' || busy} onPress={listen} style={{ flex: 1, paddingHorizontal: 5 }}/>
              <ReaderControl label={voice.speaking ? 'Stop reading' : settings.sentenceFocus ? 'Hear sentence' : 'Read to me'} accessibilityLabel={voice.speaking ? 'Stop reading to me' : settings.sentenceFocus ? 'Hear this sentence' : 'Hear this page'} icon="volume" variant="secondary" small={compact} palette={palette} disabled={busy} onPress={hearText} style={{ flex: 1, paddingHorizontal: 5 }}/>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, justifyContent: 'space-between' }}>
              <ReaderControl label={wideToolbar ? previous.label : undefined} accessibilityLabel={previous.label} icon="chevron-left" palette={palette} disabled={previous.disabled || busy} onPress={() => void move(previous)} style={{ minWidth: 44, paddingHorizontal: wideToolbar ? 10 : 0 }}/>
              <ReaderControl label="Pause" accessibilityLabel="Take a break" icon="pause" small palette={palette} disabled={busy} onPress={takeBreak} style={{ paddingHorizontal: 5 }}/>
              <ReaderControl testID="next-page" label={nextStep.label} variant="primary" palette={palette} disabled={busy} onPress={() => void move(nextStep)} style={{ flex: wideToolbar ? undefined : 1, maxWidth: 230, minWidth: wideToolbar ? 148 : undefined, paddingHorizontal: compact ? 13 : 20 }}/>
            </View>
          </View>)}
        {mode === 'quiz' && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: palette.muted, flex: 1 }}>{selected === null ? 'Choose one answer.' : selected === story.questions[questionIndex].correctIndex ? 'That’s right!' : 'Read the clue.'}</Text>
          <ReaderControl label={questionIndex === story.questions.length - 1 ? 'Finish my story' : 'Next question'} variant="primary" palette={palette} onPress={() => void nextQuestion()} disabled={selected === null || busy} style={{ flexShrink: 1, maxWidth: compact ? 180 : 240, paddingHorizontal: 12 }}/>
        </View>}
        {mode === 'result' && <ReaderControl label="Close story" icon="leaf" variant="primary" palette={palette} onPress={() => void exit()} style={{ alignSelf: 'center', width: '100%', maxWidth: 440 }}/>}
      </View>
    </View>
    {comfortOpen && <ReadingComfortSheet settings={settings} onChange={onComfortChange} onClose={() => setComfortOpen(false)}/>}
  </View>;
}
