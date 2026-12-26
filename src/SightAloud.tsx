import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Icon } from './Artwork';
import { coachFor, coachLines, praise, right } from './coach';
import { CoachBubble, CoachFace } from './CoachBubble';
import { LearningGoal } from './LearningGoal';
import { listeningAllowed } from './listening-state';
import type { Follow } from './read-with-me';
import { listenForWord } from './sight-aloud';
import { printed, SET_SIZE, type SightSet } from './sight-sets';
import { Body, Button, C, F, Heading, IconButton, Label, R, Text, styles } from './ui';
import { listensOnDevice, useOpeningLine, useReadingVoice } from './useReadingVoice';

/** On the Practice tab unless a grown-up has turned reading out loud off for this reader. */
export function SightAloudCard({ sets, open }: { sets: SightSet[] | undefined; open: () => void }) {
  const count = sets?.length ?? 0;
  const detail = count ? `${count} ${count === 1 ? 'set' : 'sets'} finished` : `Read ${SET_SIZE} words out loud.`;
  return <Pressable accessibilityRole="button" accessibilityLabel={`Say sight words. ${detail}${count ? '.' : ''} Open.`} onPress={open}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: R.lg, backgroundColor: C.sunTint, opacity: pressed ? .82 : 1 })}>
    <CoachFace coach={coachFor.sight} size={60}/>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 26, fontWeight: '600', color: C.sunInk }}>Say sight words</Text>
      <Text style={{ fontSize: 15, lineHeight: 21, color: C.sunInk }}>{detail}</Text>
    </View>
    <Icon name="chevron-right" size={20} color={C.sunInk} weight={2.6}/>
  </Pressable>;
}

/** The same size and color for every choice, so none of them looks like the right one. */
function Choice({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => ({ flex: 1, minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 6, paddingVertical: 12, borderRadius: R.md, borderWidth: 1.5, borderBottomWidth: 4, borderColor: C.lineDark, backgroundColor: pressed ? C.mint : C.white })}>
    <Icon name={icon} size={24} color={C.greenDark} weight={2.4}/>
    <Text style={{ fontFamily: F.display, fontSize: 16, lineHeight: 21, fontWeight: '600', textAlign: 'center', color: C.greenDark }}>{label}</Text>
  </Pressable>;
}

/**
 * Five words, one at a time. Sprout can say "Great job!" or nothing about a word. Every word in a
 * finished set earns its star either way, and the game is complete without a microphone.
 */
export function SightAloud({ words, owned, rate, saveError, finish, more, close }: {
  words: string[]; owned: readonly string[]; rate: number; saveError: boolean; finish: () => void; more: () => void; close: () => void;
}) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [moment, setMoment] = useState<'ready' | 'heard' | 'unsure'>('ready');
  const [matches, setMatches] = useState(0);
  const [mic, setMic] = useState(() => listeningAllowed(Platform.OS) && listensOnDevice());
  const [done, setDone] = useState(false);
  const [fresh] = useState(() => words.filter(word => !owned.includes(word)).length);
  const voice = useReadingVoice('sight-aloud-' + index + '-' + done);
  const ear = useRef<Follow | null>(null), opened = useRef(false), closed = useRef(0);
  const word = printed(words[index]);
  const listening = voice.status === 'listening', busy = voice.status === 'requesting';

  useEffect(() => {
    if (listening) { opened.current = true; closed.current = 0; }
    if (voice.status !== 'idle' || !ear.current) return;
    const found = ear.current.view().at < 0;
    ear.current = null;
    if (found) { setMoment('heard'); setMatches(count => count + 1); return; }
    // A microphone that never opens twice in a row is off. The game carries on without it.
    if (!opened.current && ++closed.current > 1) setMic(false);
    setMoment(!opened.current && closed.current > 1 ? 'ready' : 'unsure');
  }, [voice.status, listening]);

  const listen = () => {
    ear.current = listenForWord(words[index], words);
    opened.current = false;
    void voice.start(word, ear.current);
  };
  const hear = () => { ear.current = null; void voice.speak(word, rate); };
  const next = () => {
    ear.current = null;
    voice.reset();
    setMoment('ready');
    if (index + 1 < words.length) setIndex(index + 1);
    else { setDone(true); finish(); }
  };
  const leave = () => { ear.current = null; voice.reset(); close(); };
  const line = listening ? 'I’m listening.' : busy ? 'Getting ready…' : moment === 'heard' ? right : moment === 'unsure' ? coachLines.aloudAgain : mic ? coachLines.aloud : coachLines.aloudQuiet;
  // The first card says what to do. A word is never said before it is read.
  useOpeningLine(voice, ['sight', done, index, moment].join(), done ? praise.set : moment === 'heard' ? right : moment === 'unsure' ? coachLines.aloudAgain : mic ? coachLines.aloud : coachLines.aloudQuiet,
    rate, done || moment !== 'ready' || index === 0);
  const size = Math.min(word.length <= 3 ? 112 : word.length <= 5 ? 88 : 68, (width - 72) / Math.max(3, word.length) * 1.6);

  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingVertical: 10 }}>
      <View style={[styles.row, { flexWrap: 'wrap', width: '100%', maxWidth: 700, alignSelf: 'center', gap: 12 }]}>
        <IconButton name="chevron-left" label="Back to Practice" onPress={leave}/>
        <Text accessibilityRole="header" style={{ flexGrow: 1, flexShrink: 1, flexBasis: 90, fontFamily: F.display, fontSize: 20, lineHeight: 26, color: C.ink }}>Say sight words</Text>
        {mic && !done && <View accessible accessibilityLabel={matches + (matches === 1 ? ' match' : ' matches') + ' so far'} style={[styles.row, { marginLeft: 'auto', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: C.mint }]}>
          <Icon name="check" size={16} color={C.greenDark} weight={3}/><Text style={{ fontSize: 15, lineHeight: 20, fontWeight: '800', color: C.greenDark }}>{matches} {matches === 1 ? 'match' : 'matches'}</Text>
        </View>}
      </View>
    </View>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: 16 }}>
        {done ? <View style={{ alignItems: 'center', gap: 18, paddingTop: 16 }}>
          <CoachFace coach={coachFor.sight} size={124}/>
          <Heading style={{ textAlign: 'center' }}>{praise.set}</Heading>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            {words.map(item => <View key={item} accessible accessibilityLabel={printed(item) + ', star'} style={[styles.row, { gap: 7, minHeight: 46, paddingHorizontal: 15, borderRadius: R.pill, backgroundColor: C.sunTint }]}>
              <Icon name="star" size={19} color={C.sunDark} fill={C.sun}/><Text style={{ fontFamily: F.display, fontSize: 21, lineHeight: 28, fontWeight: '600', color: C.sunInk }}>{printed(item)}</Text>
            </View>)}
          </View>
          <Body style={{ textAlign: 'center', color: C.ink }}>{fresh ? `You earned ${fresh} ${fresh === 1 ? 'star' : 'stars'}.` : 'You already have a star for each of these words.'}{matches > 0 ? ` Sprout heard ${matches} ${matches === 1 ? 'match' : 'matches'}.` : ''}</Body>
          {saveError && <Body style={{ textAlign: 'center' }}>Progress may not save on this device.</Body>}
          <View style={{ width: '100%', gap: 12 }}><Button label={`Read ${SET_SIZE} more words`} icon="play" onPress={more}/><Button secondary label="Back to Practice" onPress={leave}/></View>
        </View> : <>
          {index === 0 && <LearningGoal id="aloud" min={660}/>}
          <View style={[styles.between, { gap: 10 }]}>
            <Label>WORD {index + 1} OF {words.length}</Label>
            <View accessibilityRole="progressbar" accessibilityLabel="Words in this set" accessibilityValue={{ min: 0, max: words.length, now: index }} style={{ flexDirection: 'row', gap: 6 }}>
              {words.map((item, n) => <View key={item} style={{ width: 30, height: 10, borderRadius: 5, backgroundColor: n < index || (n === index && moment === 'heard') ? C.green : n === index ? C.sunDark : C.sand }}/>)}
            </View>
          </View>
          <View accessibilityLiveRegion="polite"><CoachBubble coach={coachFor.sight} text={line} voice={voice} rate={rate}/></View>
          <View style={{ minHeight: 190, alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: R.xl, backgroundColor: moment === 'heard' ? C.mint : C.skyTint }}>
            <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontWeight: '600', fontSize: size, lineHeight: size * 1.25, color: moment === 'heard' ? C.greenDark : C.skyInk, textAlign: 'center' }}>{word}</Text>
          </View>
          {moment === 'heard' ? <Button label={index + 1 < words.length ? 'Next word' : 'Finish the set'} trailingIcon="chevron-right" onPress={next}/>
            : listening || busy ? <View style={{ alignItems: 'center', gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Stop listening" disabled={busy} onPress={() => void voice.stop()} style={({ pressed }) => ({ width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: C.sun, borderWidth: 6, borderColor: C.sunTint, opacity: pressed ? .8 : 1 })}>
                <Icon name="mic" size={38} color={C.sunInk} weight={2.4}/>
              </Pressable>
              <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: '700', color: C.ink }}>{busy ? 'Getting ready…' : 'Read it now. Tap to stop.'}</Text>
            </View>
            : <>
              {mic && moment === 'ready' && <View style={{ alignItems: 'center', gap: 10 }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Tap and read the word" onPress={listen} style={({ pressed }) => ({ width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green, borderBottomWidth: 5, borderColor: C.greenDark, opacity: pressed ? .8 : 1 })}>
                  <Icon name="mic" size={38} color={C.white} weight={2.4}/>
                </Pressable>
                <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: '700', color: C.ink }}>Tap and read the word</Text>
              </View>}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {mic && moment === 'unsure' && <Choice label="Try again" icon="mic" onPress={listen}/>}
                <Choice label="Hear the word" icon="volume" onPress={hear}/>
                <Choice label="Keep going" icon="chevron-right" onPress={next}/>
              </View>
            </>}
          {!!voice.error && <Body style={{ textAlign: 'center' }}>{voice.error}</Body>}
        </>}
      </View>
    </ScrollView>
  </View>;
}
