import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from './Artwork';
import type { SavedWord } from './types';
import { Button, C, F, IconButton, Pill, R, Text } from './ui';
import { splitAtWord } from './word-bank';

const HOLD_MS = 450, STILL = 10;
type Pointer = { nativeEvent: { button?: number; clientX: number; clientY: number }; preventDefault?: () => void };

/**
 * Press and hold for a word on the page. Phones report a long press on text themselves.
 * React Native Web does not, so the browser times it here and then ignores the click that follows.
 */
export function useHold(save: (index: number) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false), from = useRef({ x: 0, y: 0 });
  useEffect(() => () => clearTimeout(timer.current), []);
  const cancel = () => clearTimeout(timer.current);
  return {
    /** True once after a hold, so the same press does not also open word help. */
    justHeld: () => { const was = held.current; held.current = false; return was; },
    props: (index: number): object => Platform.OS !== 'web' ? { onLongPress: () => save(index) } : {
      onPointerDown: ({ nativeEvent: event }: Pointer) => {
        cancel(); held.current = false;
        if (event.button) return;
        from.current = { x: event.clientX, y: event.clientY };
        timer.current = setTimeout(() => { held.current = true; save(index); }, HOLD_MS);
      },
      onPointerMove: ({ nativeEvent: event }: Pointer) => { if (Math.hypot(event.clientX - from.current.x, event.clientY - from.current.y) > STILL) cancel(); },
      onPointerUp: cancel, onPointerCancel: cancel, onPointerLeave: cancel,
      onContextMenu: (event: Pointer) => event.preventDefault?.(),
    },
  };
}
/** A long touch on a phone browser would otherwise select the word. */
export const holdStyle = (Platform.OS === 'web' ? { userSelect: 'none', WebkitTouchCallout: 'none' } : {}) as object;

export type Kept = { word: string; added: boolean };
/** One quiet line after a word is kept. It leaves by itself. */
export function KeptWord({ kept, undo, done, ink, accent, background }: { kept: Kept; undo: () => void; done: () => void; ink: string; accent: string; background: string }) {
  useEffect(() => { const timer = setTimeout(done, 6_000); return () => clearTimeout(timer); }, [kept]);
  return <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingLeft: 14, paddingRight: 6, marginBottom: 10, borderRadius: R.md, backgroundColor: background }}>
    <Icon name="leaf" size={19} color={accent} weight={2.4}/>
    <Text style={{ flex: 1, fontFamily: F.ui, fontSize: 16, lineHeight: 22, fontWeight: '700', color: ink }}>{kept.added ? `“${kept.word}” is in your words.` : `You already have “${kept.word}”.`}</Text>
    {kept.added && <Text accessibilityRole="button" accessibilityLabel={'Undo saving ' + kept.word} onPress={undo} style={{ minWidth: 60, paddingHorizontal: 12, paddingVertical: 11, textAlign: 'center', fontFamily: F.ui, fontSize: 16, lineHeight: 22, fontWeight: '800', color: accent }}>Undo</Text>}
  </View>;
}

/** A saved word with its meaning, or with only its sentence when the reader chose the word. */
export function WordCard({ item, title, hear, known, remove, style }: { item: SavedWord; title: string; hear: () => void; known: () => void; remove: () => void; style?: StyleProp<ViewStyle> }) {
  const [asking, ask] = useState(false);
  return <View style={[{ gap: 10, padding: 20, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, style]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1, gap: 6 }}><Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 28, lineHeight: 35, fontWeight: '600', color: C.ink, flexShrink: 1 }}>{item.word}</Text>{item.mastered && <Pill label="You know this" icon="star" tint={C.sunTint} ink={C.sunInk}/>}</View>
      <IconButton name="volume" label={'Hear the word ' + item.word} onPress={hear} style={{ flexShrink: 0, backgroundColor: C.mint, borderWidth: 0 }}/>
    </View>
    {!item.own && <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 24, color: C.ink }}>{item.definition}</Text>}
    {!!item.sentence && <View style={{ gap: 3, paddingLeft: 12, borderLeftWidth: 3, borderColor: C.mintDeep }}>
      <Text style={{ fontFamily: F.ui, fontSize: 17, lineHeight: 26, color: C.ink }}>{splitAtWord(item.sentence, item.word).map((part, i) => i % 2 ? <Text key={i} style={{ fontWeight: '800', color: C.greenDark, backgroundColor: C.mint }}>{part}</Text> : part)}</Text>
      <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.muted }}>{title}</Text>
    </View>}
    {asking ? <View accessibilityLiveRegion="polite" style={{ gap: 10, marginTop: 4 }}>
      <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 24, fontWeight: '700', color: C.ink }}>Take “{item.word}” out of your words?{item.mastered ? ' You keep its star.' : ''}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button small secondary label="Keep it" onPress={() => ask(false)}/><Button small secondary label="Take it out" accessibilityLabel={'Take out ' + item.word} onPress={remove}/></View>
    </View> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 }}>
      <Button secondary small label={item.mastered ? 'Keep practicing' : 'I know this word'} icon={item.mastered ? 'refresh' : 'check'} onPress={known}/>
      <Button quiet small label="Take out" accessibilityLabel={'Take out ' + item.word + '?'} onPress={() => ask(true)}/>
    </View>}
  </View>;
}
