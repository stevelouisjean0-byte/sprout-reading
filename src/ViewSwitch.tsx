import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from './Artwork';
import { C, F, R, Text } from './ui';

/**
 * Reader and Grown-up views, in the same corner of both. A tap anywhere on it changes the view.
 * The spoken name starts with the printed words, so someone using voice control can say what they see.
 */
export function ViewSwitch({ name, grownUp = false, open, onSwitch }: { name: string; grownUp?: boolean; open?: boolean; onSwitch: () => void }) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? 'R';
  return <Pressable accessibilityRole="button" onPress={onSwitch}
    accessibilityLabel={name + ', Grown-up. ' + (grownUp ? 'Switch to reader view' : 'Open grown-up area' + (open ? ', no PIN needed now' : ''))}
    style={({ pressed }) => [v.track, { opacity: pressed ? .7 : 1 }]}>
    <View style={[v.side, v.reader, !grownUp && v.on]}>
      <View aria-hidden style={[v.initial, { backgroundColor: grownUp ? C.muted : C.green }]}><Text maxFontSizeMultiplier={1.2} style={v.letter}>{initial}</Text></View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[v.label, { flexShrink: 1, minWidth: 0 }, !grownUp && v.labelOn]}>{name}</Text>
    </View>
    <View style={[v.side, grownUp && v.on]}>
      <Icon name={grownUp || open ? 'parent' : 'lock'} size={16} color={grownUp ? C.greenDark : C.muted} weight={2.4}/>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[v.label, grownUp && v.labelOn]}>Grown-up</Text>
    </View>
  </Pressable>;
}
const v = StyleSheet.create({
  track: { flexDirection: 'row', flexShrink: 1, minWidth: 0, minHeight: 46, padding: 3, borderRadius: R.pill, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  side: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, borderRadius: R.pill },
  reader: { flexShrink: 1, minWidth: 0, gap: 7, paddingLeft: 4, paddingRight: 11 },
  on: { backgroundColor: C.mint },
  initial: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: F.display, fontWeight: '600', fontSize: 16, lineHeight: 21, color: C.white },
  label: { fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.muted },
  labelOn: { color: C.greenDark, fontWeight: '800' },
});
