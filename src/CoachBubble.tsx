import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Icon } from './Artwork';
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

type Voice = { speaking: boolean; speak: (text: string | string[], rate?: number, language?: string) => unknown; stop: () => unknown };
type Props = {
  coach: Coach; text: string; voice?: Voice; rate?: number;
  /** What the speaker plays. It is the text itself unless a word or sentence is added to it. */
  spoken?: string | string[];
  /** A word to highlight inside the text. */
  mark?: string;
  language?: string; large?: boolean;
};
/** One direction from Milo, Luna or Bibi. The speaker shows only when the exact line has a recording. */
export function CoachBubble({ coach, text, voice, rate, spoken = text, mark, language, large }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const small = width < 360 || fontScale > 1.3;
  const line = JSON.stringify(spoken);
  const recorded = useMemo(() => recordedPrompt(JSON.parse(line)).length > 0, [line]);
  const [mine, setMine] = useState(false);
  const speaking = !!voice?.speaking;
  useEffect(() => { if (!speaking) setMine(false); }, [speaking]);
  const playing = mine && speaking;
  const parts = mark ? text.split(new RegExp('\\b(' + mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'iu')) : [text];
  return <View style={b.row}>
    <CoachFace coach={coach} size={small ? 56 : 74}/>
    <View style={b.bubble}>
      <View style={b.tail}/>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Text style={b.name}>{coach}</Text>
        {voice && recorded && <Pressable accessibilityRole="button" accessibilityLabel={(playing ? 'Stop ' : 'Hear ') + coach + (playing ? '' : ': ' + text)}
          onPress={() => { if (playing) voice.stop(); else { setMine(true); voice.speak(spoken, rate, language); } }}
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
