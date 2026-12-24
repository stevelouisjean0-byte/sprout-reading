import React, { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Icon, TrioHomeBanner } from './Artwork';
import { Body, Button, C, F, Heading, IconButton, Label, R, Text, shadow } from './ui';
import { coachFor, coachLines } from './coach';
import { CoachBubble } from './CoachBubble';
import { useOpeningLine, useReadingVoice } from './useReadingVoice';
import { Meadow } from './Garden';
import { type DailyReading, paperPage } from './daily-reading';
import { printLesson } from './print-lesson';
import { spelling, type Lesson } from './word-path';

type Props = { run: DailyReading; lesson: Lesson };

function Steps({ run, dark = false }: { run: DailyReading; dark?: boolean }) {
  const steps = [
    ['Word', 'word', run.plan.wordDone],
    ['Story', 'story', run.plan.storyDone],
    ['Paper', 'paper', run.plan.paperDone],
  ] as const;
  const { fontScale, width } = useWindowDimensions();
  const stack = width < 375 || fontScale > 1.15;
  return <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 414, gap: 8 }}>
    {steps.map(([label, step, complete], i) => {
      const current = run.step === step;
      const color = dark ? C.white : C.forest;
      return <React.Fragment key={step}>
        {i > 0 && <View style={{ height: 2, flex: 1, backgroundColor: dark ? '#719982' : C.mintDeep }}/>}
        <View accessible accessibilityLabel={label + (complete ? ', finished' : current ? ', current step' : '')}
          style={{ flexDirection: stack ? 'column' : 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: current ? C.sun : complete ? C.mint : 'transparent',
            borderWidth: current || complete ? 0 : 1.5, borderColor: dark ? C.mintDeep : C.green, alignItems: 'center', justifyContent: 'center' }}>
            {complete ? <Icon name="check" color={C.greenDark} size={16} weight={3}/> :
              <Text maxFontSizeMultiplier={1.3} style={{ color: current ? C.sunInk : color, fontFamily: F.ui, fontSize: 14, fontWeight: '800' }}>{i + 1}</Text>}
          </View>
          <Text style={{ fontSize: 15, fontFamily: F.display, color, flexShrink: 1 }}>{label}</Text>
        </View>
      </React.Fragment>;
    })}
  </View>;
}

export function RoutineCard({ run, lesson, name, width, storyTitle, resume, open, stars }: Props & {
  name: string; stars?: React.ReactNode; width: number; storyTitle: string; resume: boolean; open: () => void;
}) {
  const { fontScale } = useWindowDimensions();
  const wide = width >= 740 && fontScale < 1.4;
  const done = run.step === 'done';
  const description = run.step === 'paper' ? 'Bring a pencil and a partner for ' + lesson.title + '.'
    : run.step === 'story' ? 'Your word lesson is done. Pick up ' + storyTitle + '.'
    : lesson.title + ' · ' + storyTitle;
  const title = done ? "You're done for today" : "Today's " + run.plan.limitMinutes + ' minutes';
  const artHeight = Math.round(Math.min(245, width * .50));
  return <View style={{ borderRadius: R.xl, overflow: 'hidden', backgroundColor: C.forest, boxShadow: shadow.lift }}>
    <View style={wide ? { position: 'absolute', top: 0, bottom: 0, right: 0, width: '57%' } : { height: artHeight }}>
      <TrioHomeBanner/>
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill} accessible={false}>
        <Defs><LinearGradient id="dailyShade" x1="0" y1="0" x2={wide ? '1' : '0'} y2={wide ? '0' : '1'}>
          <Stop offset={wide ? 0 : .57} stopColor={C.forest} stopOpacity={wide ? 1 : 0}/>
          <Stop offset={wide ? .35 : 1} stopColor={C.forest} stopOpacity={wide ? 0 : 1}/>
        </LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#dailyShade)"/>
      </Svg>
    </View>
    <View style={{ width: wide ? '52%' : '100%', padding: wide ? 30 : 19, marginTop: wide ? 0 : -36, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: wide ? 'flex-start' : 'space-between', gap: 14 }}>
          <Text style={{ flexShrink: 1, color: C.mintDeep, fontSize: 16, lineHeight: 22, fontFamily: F.ui, fontWeight: '800' }}>Hello, {name}!</Text>{stars}
        </View>
        <Heading style={{ color: C.white, fontSize: wide ? 38 : 31, lineHeight: wide ? 45 : 38 }}>{title}</Heading>
        {!done && <Body style={{ color: C.white }}>{description}</Body>}
      </View>
      <Steps run={run} dark/>
      {!done && <Button sunny label={run.step === 'paper' ? 'Go to paper' : resume ? 'Continue my reading' : 'Start my reading'}
        trailingIcon="chevron-right" onPress={open} style={{ alignSelf: wide ? 'flex-start' : 'stretch' }}/>}
    </View>
  </View>;
}

export function PaperActivity({ lesson, timed, close, finish, saveError, rate }: {
  lesson: Lesson; rate: number;
  timed: boolean; close: () => void; finish: () => void; saveError: boolean;
}) {
  const [hidden, setHidden] = useState(false);
  const voice = useReadingVoice('paper-' + lesson.id);
  useOpeningLine(voice, lesson.id, coachLines.paper, rate);
  const [plain, setPlain] = useState(false);
  const [printHelp, setPrintHelp] = useState(false);
  const printing = useRef(false);
  const { width, fontScale } = useWindowDimensions();
  const narrow = width < 520 || fontScale > 1.2;
  const page = paperPage(lesson.id);
  const word = spelling(lesson.extra);
  async function print() {
    if (printing.current) return;
    printing.current = true;
    try { setPrintHelp(!(await printLesson(lesson.id))); }
    catch { setPrintHelp(true); }
    finally { printing.current = false; }
  }
  return <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={s.center}>
    <View style={{ width: '100%', maxWidth: 600, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Label style={{ flexShrink: 1 }}>PAPER · 3 OF 3</Label>
        <IconButton name="close" label="Close paper activity" onPress={close}/>
      </View>
      <View style={{ gap: 8 }}>
        <Heading style={s.heading}>{timed ? "Great stopping place. Let's take it to paper." : "Let's take it to paper."}</Heading>
        <CoachBubble coach={coachFor.paper} text={coachLines.paper} voice={voice} rate={rate}/>
      </View>
      <View style={s.sheet}>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <View style={{ flexGrow: 1, flexShrink: 1, gap: 4 }}>
            <Label>YOUR PATTERN</Label>
            <Heading style={{ fontSize: 23, lineHeight: 29 }}>{lesson.title}</Heading>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Show word' : 'Hide word, ' + word}
            onPress={() => setHidden(value => !value)}
            style={({ pressed }) => ({ backgroundColor: C.sunTint, borderRadius: R.md, flexShrink: 1, minWidth: 132,
              paddingHorizontal: 18, paddingVertical: 10, gap: 2, alignItems: 'center', opacity: pressed ? .75 : 1 })}>
            <Label style={{ color: C.sunInk }}>NEW WORD</Label>
            <Text style={{ color: C.sunInk, fontFamily: F.display, fontSize: 38, lineHeight: 46 }}>{hidden ? '•••' : word}</Text>
            <Text style={{ color: C.sunInk, fontFamily: F.ui, fontWeight: '800', fontSize: 15, lineHeight: 20, textDecorationLine: 'underline' }}>
              {hidden ? 'Show word' : 'Hide word'}
            </Text>
          </Pressable>
        </View>
        <View style={{ height: 1, backgroundColor: C.line }}/>
        {plain ? <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
          <Heading style={{ fontSize: 21, lineHeight: 27 }}>A pencil and any paper will do.</Heading>
          <Body>1. Have your partner say the word, then hide it.</Body>
          <Body>2. Say each sound. Write the word on paper.</Body>
          <Body>3. Read it together. Circle today’s pattern.</Body>
        </View> : <Body>Have your partner say the word. Hide it, write it on paper, then read it together.</Body>}
        <View style={{ flexDirection: narrow ? 'column' : 'row', gap: 10 }}>
          {page !== undefined && <Button secondary icon="download" label="Print this page" onPress={() => void print()} style={narrow ? undefined : { flex: 1 }}/>}
          <Button secondary label={plain ? 'Hide directions' : 'Use any paper'} onPress={() => setPlain(!plain)} style={narrow ? undefined : { flex: 1 }}/>
        </View>
        {printHelp ? <Text accessibilityRole="alert" style={s.note}>No printout? Use any paper to finish together.</Text>
          : page !== undefined && Platform.OS === 'web' && <Text style={s.note}>In the PDF, print only page {page}.</Text>}
      </View>
      {saveError && <Text style={s.note}>Progress may not save on this device.</Text>}
      <Button label="We did it" icon="check" onPress={finish}/>
    </View>
  </ScrollView>;
}

export function RoutineDone({ growth, quiet, explore, saveError, star }: {
  star?: React.ReactNode; growth: number; quiet?: boolean; explore: () => void; saveError: boolean;
}) {
  return <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={s.center}>
    <View style={{ width: '100%', maxWidth: 450, alignItems: 'center', gap: 18 }}>
      <View style={{ borderRadius: 34, backgroundColor: C.mint, padding: 16 }}><Icon name="check" color={C.green} size={34} weight={3}/></View>
      <Heading style={[s.heading, { textAlign: 'center' }]}>You're done for today</Heading>
      {star}
      {!quiet && <View style={{ width: '100%', gap: 12 }}>
        <Meadow growth={growth}/>
        <Body style={{ textAlign: 'center', color: C.greenDark }}>Your paper practice added one step to your garden.</Body>
      </View>}
      {saveError && <Text style={s.note}>Progress may not save on this device.</Text>}
      <Button small quiet label="Keep exploring" onPress={explore}/>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, paddingBottom: 32 },
  heading: { fontSize: 32, lineHeight: 40, color: C.forest },
  sheet: { gap: 18, padding: 20, borderRadius: R.lg, backgroundColor: C.white, boxShadow: shadow.card },
  note: { fontFamily: F.ui, color: C.muted, fontSize: 14, lineHeight: 21 },
});
