import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from './Artwork';
import { carrySentences } from './carry-sentences';
import type { CarryNote, CarryResult } from './carry-over';
import { beginCheck, nextStep, practiceAfterCheck, promptShown, recordAnswer, results } from './paper-check';
import type { PracticeResult, Reader } from './types';
import { Body, Button, C, F, Heading, IconButton, Label, R, Text, shadow } from './ui';
import { lessons, type Draft } from './word-path';

const steps = ['read', 'record-read', 'spell', 'record-spell', 'next'] as const;
const options: [CarryResult, string][] = [
  ['alone', 'Without a hint or a model'],
  ['help', 'After a hint or some help'],
  ['not-yet', 'Still working on this word'],
];

type Props = {
  unit: string; reader: Reader; history: PracticeResult[]; saveError: string | null;
  save: (note: Omit<CarryNote, 'date'>) => void; practice: (draft: Draft) => void; close: () => void;
};

// Rendered in place of the settings form, inside the already unlocked parent modal.
export function CarryCheck({ unit, reader, history, saveError, save, practice, close }: Props) {
  const [check, setCheck] = useState(() => beginCheck(reader, unit));
  const [confirm, setConfirm] = useState(false);
  const answered = useRef(new Set<string>());
  const lesson = lessons.find(l => l.id === unit)!;
  const reading = check.step === 'read' || check.step === 'record-read';
  const word = reading ? check.readWord : check.spellWord;
  const index = steps.indexOf(check.step);
  const next = nextStep(check);
  const action = next?.together ? practiceAfterCheck(reader, history, unit) : undefined;
  function answer(result: CarryResult) {
    if (answered.current.has(check.step)) return;
    const answer = recordAnswer(check, result);
    if (!answer) return;
    answered.current.add(check.step);
    save(answer.note);
    setCheck(answer.next);
  }

  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={s.header}>
      <View style={{ flex: 1, gap: 4 }}>
        <Label>GROWN-UPS · PAPER CHECK</Label>
        <Heading style={s.title}>{reader.name} · {lesson.title}</Heading>
      </View>
      <IconButton name="close" label="Close paper check" onPress={close}/>
    </View>
    <ScrollView key={check.step + String(confirm)} contentContainerStyle={s.page}>
      <View style={{ gap: 20, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        <View style={{ gap: 10 }} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', gap: 6 }} accessible={false}>
            {steps.map((key, i) => <View key={key} style={{ height: 6, flex: 1, borderRadius: 4,
              backgroundColor: i === index ? C.sunDark : i < index ? C.green : C.lineDark }}/>)}
          </View>
          <Label>STEP {index + 1} OF 5</Label>
        </View>
        {saveError && <Text accessibilityRole="alert" style={[s.small, { color: C.coralInk }]}>{saveError}</Text>}
        {check.step === 'read' || check.step === 'spell' ? <>
          <View style={{ gap: 7 }}>
            <Heading style={s.question}>{reading ? 'Read a new word' : 'Spell a new word'}</Heading>
            <Body>Keep this screen facing you.</Body>
          </View>
          <View style={s.sheet}>
            <View style={s.paperWord}>
              <Label style={{ color: C.greenDark }}>{reading ? 'WRITE THIS WORD' : 'SAY THIS WORD'}</Label>
              <Text style={s.word}>{word}</Text>
            </View>
            {reading ? <>
              <Body style={s.instruction}>Write <Text style={s.bold}>{word}</Text> on paper. Do not say it.</Body>
              <Body style={s.instruction}>Ask “What word is this?”</Body>
            </> : <>
              <Body style={s.instruction}>Cover the paper. Say <Text style={s.bold}>{word}</Text>. Use it in a sentence.</Body>
              <Body style={{ color: C.greenDark }}>“{carrySentences[word]}”</Body>
              <Body style={s.instruction}>Ask your reader to write it.</Body>
            </>}
          </View>
          <View style={s.tip}>
            <Icon name={reading ? 'heart' : 'leaf'} size={20} color={C.greenDark}/>
            <Body style={{ flex: 1, color: C.greenDark }}>{reading
              ? 'If your reader says the word the way your family or community says it, that counts.'
              : 'Give them time to try before you offer a hint.'}</Body>
          </View>
          <Button label={reading ? 'Record reading' : 'Record spelling'} trailingIcon="chevron-right"
            onPress={() => setCheck(promptShown)}/>
        </> : next ? <>
          {confirm && action ? <>
            <Heading style={s.question}>Switch lessons?</Heading>
            <Body>Starting {lesson.title} will replace the unfinished word lesson. Finished work and paper checks stay safe.</Body>
            <Button label="Switch lesson" onPress={() => practice(action.draft)}/>
            <Button secondary label="Keep my place" onPress={() => setConfirm(false)}/>
          </> : <>
            <Heading style={s.question}>What to try next</Heading>
            <View style={[s.tip, { padding: 20 }]}>
              <Icon name="leaf" size={24} color={C.greenDark}/>
              <Text style={{ fontFamily: F.display, fontSize: 21, lineHeight: 28, color: C.forest, flex: 1 }}>{next.text}</Text>
            </View>
            <View style={s.sheet}>
              {(['read', 'spell'] as const).map(task => <View key={task} style={s.row}>
                <Body style={{ color: C.ink }}>{task === 'read' ? 'Read' : 'Spell'} · {task === 'read' ? check.readWord : check.spellWord}</Body>
                <Text style={s.bold}>{results[check[task]!]}</Text>
              </View>)}
              <Text style={s.small}>These observations stay separate from scores and rewards.</Text>
            </View>
            {action && <Button label={'Practice ' + lesson.title} icon="book"
              onPress={() => action.replace ? setConfirm(true) : practice(action.draft)}/>}
            <Button secondary={!!action} label="Back to family settings" onPress={close}/>
          </>}
        </> : <>
          <View style={{ gap: 8 }}>
            <Heading style={s.question}>How did {reader.name} {reading ? 'read' : 'spell'} “{word}”?</Heading>
            <Body>Choose what you noticed on paper.</Body>
          </View>
          <View style={{ gap: 12 }}>
            {options.map(([value, hint]) => <Pressable key={value} accessibilityRole="button"
              accessibilityLabel={results[value]} accessibilityHint={hint} onPress={() => answer(value)}
              style={({ pressed }) => [s.choice, pressed && { backgroundColor: C.mint }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 26, color: C.ink }}>{results[value]}</Text>
                <Text style={s.small}>{hint}</Text>
              </View>
              <Icon name="chevron-right" size={22} color={C.greenDark}/>
            </Pressable>)}
          </View>
          <Button small quiet label="See the word again" onPress={() => setCheck({ ...check, step: reading ? 'read' : 'spell' })}/>
        </>}
      </View>
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  header: { paddingVertical: 17, paddingHorizontal: 20, gap: 12, flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line },
  title: { color: C.forest, fontSize: 24, lineHeight: 30 },
  question: { color: C.forest, fontSize: 30, lineHeight: 37 },
  page: { padding: 20, paddingBottom: 32, flexGrow: 1 },
  sheet: { borderRadius: R.lg, padding: 20, gap: 14, backgroundColor: C.white, boxShadow: shadow.card },
  paperWord: { paddingHorizontal: 8, paddingVertical: 14, alignItems: 'center', backgroundColor: C.sunTint, borderRadius: R.md, gap: 3 },
  word: { fontFamily: F.display, fontSize: 48, lineHeight: 58, color: C.forest, textAlign: 'center' },
  instruction: { fontSize: 18, lineHeight: 27, color: C.ink },
  bold: { fontFamily: F.ui, fontWeight: '800', color: C.greenDark, fontSize: 18, lineHeight: 26 },
  small: { fontFamily: F.ui, color: C.muted, fontSize: 15, lineHeight: 22 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16, borderRadius: R.md, backgroundColor: C.mint },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  choice: { padding: 17, minHeight: 64, borderRadius: R.md, backgroundColor: C.white, boxShadow: shadow.card,
    flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: C.line },
});
