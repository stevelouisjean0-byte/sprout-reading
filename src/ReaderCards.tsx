import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from './Artwork';
import { grades } from './data-schema';
import { gradeLabel, profile, profileLine } from './reader-profile';
import type { Grade, Reader } from './types';
import { C, Chip, F, LEVEL, R, Text } from './ui';

const LevelDot = ({ level }: Pick<Reader, 'level'>) => <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: LEVEL[level].dot }}/>;

/** Choose a reader. Each card shows the grade and reading group a grown-up picked. */
export function ReaderCards({ readers, active, select }: { readers: readonly Reader[]; active: string; select: (id: string) => void }) {
  return <View style={s.list}>{readers.map(reader => {
    const selected = reader.id === active, { grade, level, spoken } = profile(reader);
    return <Pressable key={reader.id} accessibilityRole="button" accessibilityLabel={`Select reader ${reader.name}. ${spoken}`} accessibilityState={{ selected }} onPress={() => select(reader.id)}
      style={({ pressed }) => [s.card, selected && s.selected, { opacity: pressed ? .7 : 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[s.initial, selected && { backgroundColor: C.green }]}><Text style={[s.letter, selected && { color: C.white }]}>{Array.from(reader.name.trim())[0]?.toUpperCase() ?? 'R'}</Text></View>
        <Text numberOfLines={1} style={s.name}>{reader.name}</Text>
        {selected && <Icon name="check" size={17} color={C.green}/>}
      </View>
      <View style={{ gap: 2 }}>
        <Text style={[s.detail, reader.grade && { color: C.ink }]}>{grade}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><LevelDot level={reader.level}/><Text style={[s.detail, { color: C.ink }]}>{level}</Text></View>
      </View>
    </Pressable>;
  })}</View>;
}

/** The same two labels wherever the grown-up area names a reader. */
export function ProfileLine({ reader }: { reader: Reader }) {
  return <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><LevelDot level={reader.level}/><Text style={[s.detail, { flexShrink: 1, color: C.ink }]}>{profileLine(reader)}</Text></View>;
}

export function GradePicker({ reader, change }: { reader: Reader; change: (grade: Grade | undefined) => void }) {
  return <View style={{ gap: 10 }}>
    <Text style={s.label}>Grade for {reader.name}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Chip label="Not set" selected={!reader.grade} onPress={() => change(undefined)}/>
      {grades.map(grade => <Chip key={grade} label={grade} accessibilityLabel={gradeLabel(grade)} selected={reader.grade === grade} onPress={() => change(grade)}/>)}
    </View>
    <Text style={s.caption}>{reader.grade ? gradeLabel(reader.grade) + '. ' : ''}You choose the grade. Sprout never works it out from reading, and it changes no stories or scores.</Text>
  </View>;
}

const s = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: '45%', flexGrow: 1, minWidth: 130, gap: 9, padding: 12, borderWidth: 1.5, borderRadius: R.md, borderColor: C.line, backgroundColor: C.white },
  selected: { backgroundColor: C.mint, borderColor: C.green },
  initial: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.sand, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: F.display, fontWeight: '600', fontSize: 17, lineHeight: 22, color: C.ink },
  name: { flex: 1, fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '800', color: C.ink },
  detail: { fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.muted },
  label: { fontFamily: F.ui, fontSize: 15, lineHeight: 23, fontWeight: '800', color: C.ink },
  caption: { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted },
});
