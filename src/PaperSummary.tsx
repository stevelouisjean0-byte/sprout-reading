import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from './Artwork';
import { adultStatus, paperOverview, results } from './paper-check';
import type { Reader, PracticeResult } from './types';
import { Body, Button, C, F, Heading, Label, R, Text } from './ui';

type Props = { initialUnit?: string; reader: Reader; history: PracticeResult[]; open: (unit: string) => void };

export function PaperSummary({ reader, history, open, initialUnit }: Props) {
  const [choosing, setChoosing] = useState(false);
  const [unit, setUnit] = useState(initialUnit);
  const { states, carried, suggested } = paperOverview(reader, history);
  const selected = states.find(row => row.unit === unit) ?? suggested;
  if (!selected) return null;
  const label = selected.pending ? 'Continue paper check'
    : selected.status === 'ready' ? adultStatus.ready : 'Start paper check';
  const note = reader.paper?.find(n => n.unit === selected.unit);
  const description = carried.length
    ? carried.map(row => row.title).join(' · ')
    : states.some(row => row.latest)
      ? 'A pattern counts when your reader reads and spells new words on paper without help.'
      : 'No paper checks yet. The first one takes about two minutes.';
  return <View style={s.card}>
    <View style={s.hero} accessibilityLiveRegion="polite">
      <View style={s.row}>
        <View style={s.count}>
          <Text style={{ fontSize: 30, lineHeight: 37, fontFamily: F.display, color: C.sunInk }}>{carried.length}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Label style={{ color: C.mintDeep }}>{reader.name} · PAPER CHECKS</Label>
          <Heading style={{ fontSize: 21, lineHeight: 27, color: C.white }}>Carries over to paper</Heading>
        </View>
      </View>
      <Body style={{ color: C.white }}>{description}</Body>
    </View>
    <View style={{ padding: 16, gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose pattern" accessibilityState={{ expanded: choosing }}
        style={({ pressed }) => [s.row, { minHeight: 48, opacity: pressed ? .7 : 1 }]}
        onPress={() => setChoosing(!choosing)}>
        <View style={{ flex: 1, gap: 3 }}>
          <Label>CHOOSE PATTERN</Label>
          <Heading style={{ fontSize: 22, lineHeight: 28 }}>{selected.title}</Heading>
        </View>
        <View style={{ transform: [{ rotate: choosing ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron-right" color={C.greenDark} size={23}/>
        </View>
      </Pressable>
      {choosing ? states.map(row => <Pressable key={row.unit} accessibilityRole="button"
        accessibilityLabel={row.title + ', ' + adultStatus[row.status]} accessibilityState={{ selected: row === selected }}
        onPress={() => { setUnit(row.unit); setChoosing(false); }}
        style={({ pressed }) => [s.row, { padding: 10, minHeight: 52, borderRadius: R.sm,
          backgroundColor: pressed || row === selected ? C.mint : C.white }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{row.title}</Text>
          <Text style={s.caption}>{row.pending ? 'Finish spelling' : adultStatus[row.status]}</Text>
        </View>
        {row === selected && <Icon name="check" color={C.greenDark} size={20}/>}
      </Pressable>) : <>
        {selected.pending ? <Body>Reading recorded. Pick up with spelling.</Body>
          : selected.status !== 'ready' && selected.status !== 'carries-over' && <Text style={s.name}>{adultStatus[selected.status]}</Text>}
        {selected.read && <Text style={s.caption}>Read · {results[selected.read.result]} · {selected.read.date}</Text>}
        {selected.spell && !selected.pending && <Text style={s.caption}>Spell · {results[selected.spell.result]} · {selected.spell.date}</Text>}
        {note && <View style={{ gap: 2 }}>
          <Text style={s.caption}>Earlier note · {note.date}</Text>
          <Text style={s.caption}>{note.independent ? 'Wrote it independently' : 'Needed help'}</Text>
        </View>}
        <Button label={label} onPress={() => open(selected.unit)} trailingIcon="chevron-right"/>
      </>}
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: R.lg, overflow: 'hidden' },
  hero: { backgroundColor: C.forest, gap: 12, padding: 18 },
  count: { backgroundColor: C.sun, paddingHorizontal: 10, paddingVertical: 4, minWidth: 49, minHeight: 49,
    alignItems: 'center', justifyContent: 'center', borderRadius: R.md },
  name: { fontFamily: F.ui, fontSize: 16, lineHeight: 22, fontWeight: '800', color: C.greenDark },
  caption: { fontFamily: F.ui, fontSize: 15, lineHeight: 22, color: C.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
