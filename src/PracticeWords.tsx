import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Switch, View, useWindowDimensions } from 'react-native';
import { Icon } from './Artwork';
import { findRange } from './audio-plan';
import { coachFor, coachLines } from './coach';
import { CoachBubble } from './CoachBubble';
import { LearningGoal } from './LearningGoal';
import { lineFor, reasonText, toPractice, type PracticeWord } from './practice-words';
import { normalize } from './reading-engine';
import { recordedWord } from './spoken-library';
import { STORY_NARRATION } from './story-audio';
import type { Reader, Story } from './types';
import { Body, Button, C, F, Heading, IconButton, Label, R, Text, styles } from './ui';
import { askForMicrophone, listensOnDevice, microphoneAccess, useOpeningLine, useReadingVoice, type MicrophoneAccess } from './useReadingVoice';
import { wordSoundsLicense } from './word-sounds-license';

/** Opens the list from the Practice tab. Nothing shows until there is a word to visit. */
export function PracticeWordsCard({ words, open }: { words: PracticeWord[] | undefined; open: () => void }) {
  const waiting = toPractice(words);
  if (!waiting.length) return null;
  const sample = waiting.slice(0, 3).map(item => item.word).join(' · ');
  return <Pressable accessibilityRole="button" accessibilityLabel={`Words to visit again. ${waiting.length} ${waiting.length === 1 ? 'word' : 'words'}. Open.`} onPress={open}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: R.lg, backgroundColor: C.skyTint, opacity: pressed ? .82 : 1 })}>
    <View style={{ minWidth: 52, height: 52, paddingHorizontal: 8, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white }}>
      <Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: 24, lineHeight: 30, color: C.skyInk }}>{waiting.length}</Text>
    </View>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 26, fontWeight: '600', color: C.skyInk }}>Words to visit again</Text>
      <Text numberOfLines={1} style={{ fontSize: 15, lineHeight: 21, color: C.skyInk }}>{sample}</Text>
    </View>
    <Icon name="chevron-right" size={20} color={C.skyInk} weight={2.6}/>
  </Pressable>;
}

/** The reader's list, with each word in the line it came from. */
export function PracticeWordsScreen({ words, stories, rate, saveError, mark, close }: {
  words: PracticeWord[] | undefined; stories: Story[]; rate: number; saveError: boolean; mark: (word: string, known: boolean) => void; close: () => void;
}) {
  const { width } = useWindowDimensions();
  const compact = width < 600;
  const voice = useReadingVoice('practice-words');
  // A word stays in view after the reader marks it, so a mistaken tap can be undone.
  const [shown] = useState(() => toPractice(words).map(item => item.word));
  const list = (words ?? []).filter(item => shown.includes(item.word));
  useOpeningLine(voice, 'list', coachLines.words, rate, shown.length > 0);
  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingVertical: 10 }}>
      <View style={[styles.row, { width: '100%', maxWidth: 760, alignSelf: 'center', gap: 12 }]}>
        <IconButton name="chevron-left" label="Back to Practice" onPress={() => { voice.reset(); close(); }}/>
        <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.display, fontSize: 20, lineHeight: 26, color: C.ink }}>Words to visit again</Text>
      </View>
    </View>
    <ScrollView contentContainerStyle={{ padding: compact ? 16 : 30, paddingBottom: 40 }}>
      <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center', gap: 14 }}>
        {list.length > 0 && <LearningGoal id="words" color={C.skyInk}/>}
        <CoachBubble coach={coachFor.words} text={coachLines.words} voice={voice} rate={rate}/>
        {saveError && <Body>Progress may not save on this device.</Body>}
        {!!voice.error && <Text accessibilityLiveRegion="polite" style={styles.body}>{voice.error}</Text>}
        {list.map(item => {
          const story = stories.find(s => s.id === item.storyId);
          const line = lineFor(item, story?.paragraphs);
          const word = recordedWord(item.word, item.storyId);
          const asset = STORY_NARRATION[item.storyId];
          const spokenLine = line && asset && findRange(asset, line);
          return <View key={item.word} style={[styles.card, { padding: compact ? 18 : 22, gap: 12 }]}>
            <View style={[styles.between, { gap: 12, flexWrap: 'wrap' }]}>
              <Heading style={{ fontSize: 34, lineHeight: 42, fontWeight: '600', flexShrink: 1 }}>{item.word}</Heading>
              {word && <Button secondary small icon="volume" label="Hear it" accessibilityLabel={'Hear it: ' + item.word} onPress={() => void voice.playRecording([word], rate)}/>}
            </View>
            {line && <Text style={{ fontSize: 20, lineHeight: 31, color: C.ink }}>
              {line.split(/(\s+)/u).map((part, i) => <Text key={i} style={normalize(part) === normalize(item.word) ? { fontWeight: '800', color: C.skyInk, backgroundColor: C.skyTint } : undefined}>{part}</Text>)}
            </Text>}
            {story && <Label style={{ color: C.muted }}>{story.title}</Label>}
            {!word && <Body>Try reading this word together. It has no recording yet.</Body>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {spokenLine && <Button quiet small icon="volume" label="Hear the line" accessibilityLabel={'Hear the line: ' + item.word} onPress={() => void voice.playRecording([spokenLine], rate)}/>}
              <Button small secondary={!!item.known} icon={item.known ? 'refresh' : 'check'} label={item.known ? 'Keep practicing' : 'I can read it'}
                accessibilityLabel={(item.known ? 'Keep practicing: ' : 'I can read it: ') + item.word} onPress={() => mark(item.word, !item.known)}/>
            </View>
            {item.known && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="star" size={20} color={C.sunDark} fill={C.sun}/>
              <Text accessibilityLiveRegion="polite" style={{ flexShrink: 1, fontWeight: '800', fontSize: 16, color: C.green }}>You worked on that one. It earned a star.</Text></View>}
          </View>;
        })}
        {list.length > 0 && list.every(item => item.known) && <View accessibilityLiveRegion="polite" style={[styles.card, { padding: compact ? 18 : 22, gap: 12, backgroundColor: C.mint }]}>
          <Heading style={{ fontSize: 22, lineHeight: 28 }}>Every word on your list has a star.</Heading>
          <Button label="Back to Practice" onPress={() => { voice.reset(); close(); }}/>
        </View>}
        {!list.length && <Body>No words are waiting. Read a story and come back any time.</Body>}
      </View>
    </ScrollView>
  </View>;
}

const caption = { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted } as const;
const description = { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted } as const;
const title = { fontFamily: F.display, fontSize: 23, lineHeight: 30, fontWeight: '400' } as const;

/** One grown-up switch for both kinds of reading out loud. On until someone turns it off for this reader. */
export function ReadWithMeSetting({ reader, on, available, change }: { reader: Reader; on: boolean; available: boolean; change: (on: boolean) => void }) {
  const [listens] = useState(() => available && listensOnDevice());
  const [access, setAccess] = useState<MicrophoneAccess>('none');
  useEffect(() => {
    if (!listens || !on) return;
    let current = true;
    void microphoneAccess().then(next => { if (current) setAccess(next); });
    return () => { current = false; };
  }, [listens, on]);
  const turn = (next: boolean) => { change(next); if (next && listens) void askForMicrophone().then(setAccess); };
  const [notice, showNotice] = useState(false);
  const strong = { fontWeight: '800' } as const;
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
      <View style={{ flex: 1, gap: 6 }}><Heading style={title}>Reading out loud</Heading><Text style={caption}>For {reader.name}. {on ? 'On, with no PIN needed.' : 'Turned off for this reader.'}</Text></View>
      <Switch accessibilityLabel={'Reading out loud for ' + reader.name} hitSlop={10} value={on}
        trackColor={{ false: C.lineDark, true: C.green }} thumbColor={C.white} onValueChange={turn}/>
    </View>
    {listens && on && access === 'ready' && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Icon name="mic" size={18} color={C.green} weight={2.3}/><Text style={{ ...caption, flex: 1, color: C.greenDark, fontWeight: '700' }}>The microphone is ready on this device.</Text></View>}
    {listens && on && access === 'blocked' && <View style={{ gap: 10, padding: 16, borderRadius: R.lg, backgroundColor: C.paper }}>
      <Text style={{ ...caption, color: C.ink }}>This device’s settings block the microphone or speech recognition for Sprout. Turn on both, and {reader.name} can read out loud.</Text>
      <Button secondary label="Open device settings" icon="settings" onPress={() => void Linking.openSettings().catch(() => {})} style={{ alignSelf: 'flex-start' }}/>
    </View>}
    {listens && <Text style={description}><Text style={strong}>Read With Me, in stories:</Text> Sprout reads each page first. Then the microphone opens for {reader.name}, and words light up as they are read aloud. <Text style={strong}>I read</Text> skips straight to {reader.name}’s turn. Words that were not heard, sounded like another word or came after a long pause turn soft blue and join a practice list.</Text>}
    <Text style={description}><Text style={strong}>Say sight words, on Practice:</Text> five words, one at a time. {listens ? 'Sprout says when it hears a match. ' : `${reader.name} reads each word out loud and moves on. `}Every word in a finished set earns its star{listens ? ' either way' : ''}.</Text>
    <Text style={caption}>{listens ? 'Speech is recognized on this device only. Sprout never records, saves or sends it. Both still work if you turn off the microphone. Listening makes mistakes, so it never changes a score, a star or the next page.'
      : available ? 'This device cannot recognize speech without sending it to the internet, so the microphone stays off here.'
      : 'The microphone stays off in the browser. Read With Me, where the words in a story light up, needs the iPhone or Android app.'}</Text>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: notice }} onPress={() => showNotice(!notice)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.green }}>{notice ? 'Hide word list credit' : 'Word list credit'}</Text>
    </Pressable>
    {notice && <Text style={{ fontFamily: F.ui, fontSize: 13, lineHeight: 19, color: C.muted }}>{wordSoundsLicense}</Text>}
  </>;
}

/** What the device noticed, for a grown-up to use when reading together. */
export function PracticeWordsReport({ reader, stories, remove }: { reader: Reader; stories: Story[]; remove: (word: string) => void }) {
  const [all, showAll] = useState(false);
  const waiting = toPractice(reader.practiceWords);
  const learned = (reader.practiceWords ?? []).length - waiting.length;
  if (!waiting.length && !learned) return null;
  const visible = all ? waiting : waiting.slice(0, 6);
  return <View style={{ gap: 12, padding: 18, borderRadius: R.lg, backgroundColor: C.skyTint }}>
    <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 21, lineHeight: 27, color: C.ink }}>Words to read together</Text>
    <Text style={{ ...description, color: C.skyInk }}>From Read With Me. Listening can miss a word that was read well, so use this as a place to start. It is not a score.</Text>
    {visible.map(item => <View key={item.word} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: '#C3DAF0' }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.display, fontSize: 19, lineHeight: 25, fontWeight: '600', color: C.ink }}>{item.word}</Text>
        <Text style={{ ...caption, color: C.skyInk }}>{reasonText[item.why]}{item.times > 1 ? ` · ${item.times} readings` : ''} · {stories.find(s => s.id === item.storyId)?.title ?? 'A family story'}</Text>
      </View>
      <Button quiet small label="Remove" accessibilityLabel={'Remove ' + item.word} onPress={() => remove(item.word)}/>
    </View>)}
    {waiting.length > 6 && <Button secondary small label={all ? 'Show fewer words' : `Show all ${waiting.length} words`} onPress={() => showAll(!all)}/>}
    {learned > 0 && <Text style={{ ...caption, color: C.skyInk }}>{reader.name} marked {learned} {learned === 1 ? 'word' : 'words'} as ready.</Text>}
  </View>;
}
