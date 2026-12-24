import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Icon } from './Artwork';
import type { Clip } from './audio-plan';
import type { Coach } from './coach';
import { recordedPrompt } from './spoken-library';
import { C, F, R, Text } from './ui';

const faces: Record<Coach, number> = {
  Milo: require('../assets/illustrations/coach-milo.jpg'),
  Luna: require('../assets/illustrations/coach-luna.jpg'),
  Bibi: require('../assets/illustrations/coach-bibi.jpg'),
};
/** Decorative. The bubble beside it carries the name. */
export function CoachFace({ coach, size = 72 }: { coach: Coach; size?: number }) {
  return <Image source={faces[coach]} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" alt=""
    style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: C.white, backgroundColor: C.skyTint }}/>;
}

type Voice = { speaking: boolean; now?: Clip; speak: (text: string | string[], rate?: number, language?: string) => unknown; stop: () => unknown };
type Props = {
  coach: Coach; text: string; voice?: Voice; rate?: number;
  /** What the speaker plays. It is the text itself unless a word or sentence is added to it. */
  spoken?: string | string[];
  /** A word to highlight inside the text. */
  mark?: string;
  language?: string; large?: boolean;
  /** A smaller bubble that is its own button, for pages that need the room. */
  compact?: boolean;
  /** Its button also stops any other sound on the page. */
  stopsAll?: boolean;
};
/** One direction from Milo, Luna or Bibi. The speaker shows only when the exact line has a recording. */
export function CoachBubble({ coach, text, voice, rate, spoken = text, mark, language, large, compact, stopsAll }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const small = width < 360 || fontScale > 1.3;
  const line = JSON.stringify(spoken);
  const recorded = useMemo(() => recordedPrompt(JSON.parse(line)), [line]);
  // The line may have started by itself when the card opened.
  const playing = !!voice?.speaking && (stopsAll || (recorded.length > 0 && voice.now === recorded[0]));
  const press = () => { if (playing) voice?.stop(); else voice?.speak(spoken, rate, language); };
  if (compact) {
    const hears = !!voice && recorded.length > 0;
    return <View style={[b.row, { gap: 11 }]}>
      <CoachFace coach={coach} size={52}/>
      <Pressable accessibilityRole={hears ? 'button' : 'text'} accessibilityLabel={hears ? (playing ? 'Stop ' + coach : 'Hear ' + coach + ': ' + text) : coach + ': ' + text} disabled={!hears} onPress={press}
        style={({ pressed }) => [b.bubble, { gap: 1, paddingHorizontal: 13, paddingTop: 7, paddingBottom: 9, backgroundColor: pressed ? C.mint : C.white }]}>
        <View style={[b.tail, { top: 17 }]}/>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={b.name}>{coach}</Text>
          {hears && <View style={[b.speaker, { width: 28, height: 28, borderRadius: 14 }]}><Icon name={playing ? 'pause' : 'volume'} size={15} color={C.white} weight={2.6}/></View>}
        </View>
        <Text style={{ fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.ink }}>{text}</Text>
      </Pressable>
    </View>;
  }
  const parts = mark ? text.split(new RegExp('\\b(' + mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'iu')) : [text];
  return <View style={b.row}>
    <CoachFace coach={coach} size={small ? 56 : 74}/>
    <View style={b.bubble}>
      <View style={b.tail}/>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Text style={b.name}>{coach}</Text>
        {voice && recorded.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel={(playing ? 'Stop ' : 'Hear ') + coach + (playing ? '' : ': ' + text)}
          onPress={press}
          style={({ pressed }) => [b.speaker, { opacity: pressed ? .75 : 1 }]}>
          <Icon name={playing ? 'pause' : 'volume'} size={22} color={C.white} weight={2.4}/>
        </Pressable>}
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: large ? 25 : 21, lineHeight: large ? 34 : 29, color: C.ink }}>
        {parts.map((part, i) => i % 2 ? <Text key={i} style={{ fontFamily: F.display, fontWeight: '600', color: C.skyInk, backgroundColor: C.skyTint }}>{part}</Text> : part)}
      </Text>
    </View>
  </View>;
}
const b = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 13, width: '100%' },
  bubble: { flex: 1, minWidth: 0, gap: 3, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  tail: { position: 'absolute', left: -9, top: 25, width: 16, height: 16, backgroundColor: C.white, borderLeftWidth: 1.5, borderBottomWidth: 1.5, borderColor: C.line, transform: [{ rotate: '45deg' }] },
  name: { fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '800', color: C.green },
  speaker: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green },
});
