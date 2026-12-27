import React, { useState } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { activityGuide, activityIds, exampleFor, homeLine, learningLine, type ActivityId, type GuideLanguage } from './activity-guide';
import { Icon } from './Artwork';
import { Body, C, F, Heading, R, Text } from './ui';
import { useRoom } from './useRoom';

/**
 * The shortest window, in points, that has room for a line or an example. On a shorter one the screen keeps the
 * layout it had, so nothing a child needs is pushed off it. A screen with less room to spare passes a larger `min`.
 * The height is the room the app draws in, with the status bar, the notch and the home bar already taken off.
 */
export const ROOM = 600;
/** A window this tall has room for an example that starts open. */
export const ROOM_OPEN = 700;

/** One line on an activity's start page that says what the child is learning. Nothing is shown when the line may not be, or when there is no room. */
export function LearningGoal({ id, language = 'en', color = C.forest, min = ROOM, style }: { id: ActivityId; language?: GuideLanguage; color?: string; min?: number; style?: ViewStyle }) {
  const { height } = useRoom();
  const line = learningLine(id, language);
  if (!line || height < min) return null;
  return <View accessible accessibilityRole="text" accessibilityLabel={line} style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }, style]}>
    <View aria-hidden style={{ marginTop: 3 }}><Icon name="leaf" size={18} color={color} weight={2.4}/></View>
    <Text style={{ flex: 1, fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '700', color }}>{line}</Text>
  </View>;
}

/**
 * A worked example the reader can open, close and open again. `open` starts it showing, for a start page with room.
 * In the middle of an activity it starts closed, so the question and its answers keep their place.
 */
export function WorkedExample({ id, language = 'en', open: first = false, color = C.forest, min = ROOM, style }: { id: ActivityId; language?: GuideLanguage; open?: boolean; color?: string; min?: number; style?: ViewStyle }) {
  const { height } = useRoom();
  const example = exampleFor(id, language);
  const [open, setOpen] = useState(first && height >= ROOM_OPEN);
  if (!example || height < min) return null;
  const label = open ? 'Hide the example' : 'See an example';
  return <View style={[{ gap: 8 }, style]}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
      style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 14, borderRadius: R.lg, borderWidth: 1.5, borderColor: color, opacity: pressed ? .75 : 1 })}>
      <View aria-hidden><Icon name="leaf" size={16} color={color} weight={2.4}/></View>
      <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 22, fontWeight: '700', color }}>{label}</Text>
    </Pressable>
    {open && <View accessibilityLiveRegion="polite" style={{ gap: 6, padding: 14, borderRadius: R.md, backgroundColor: C.paper, borderWidth: 1, borderColor: C.sand }}>
      <Text style={{ fontFamily: F.display, fontSize: 22, lineHeight: 31, color: C.ink }}>{example.show}</Text>
      <Text style={{ fontFamily: F.ui, fontSize: 17, lineHeight: 26, color: C.ink }}>{example.why}</Text>
    </View>}
  </View>;
}

/**
 * For the grown-up area: what each activity teaches and one thing to do next, away from the screen. The list is
 * eighteen cards long, so it opens when a grown-up asks for it and the settings under it stay within reach.
 */
export function ActivityGuide({ language = 'en' }: { language?: GuideLanguage }) {
  const [open, setOpen] = useState(false);
  const rows = activityIds.flatMap(id => { const learning = learningLine(id, language), home = homeLine(id, language); return learning && home ? [{ id, title: activityGuide[id].title[language], learning, home }] : []; });
  if (!rows.length) return null;
  const label = open ? 'Hide the list' : `Show all ${rows.length} activities`;
  return <View style={{ gap: 12 }}>
    <Heading style={{ fontSize: 22, lineHeight: 28 }}>What each activity teaches</Heading>
    <Body>One line for the reader and one next step for you, away from the screen.</Body>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
      style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16, borderRadius: R.md, borderWidth: 1.5, borderColor: C.lineDark, backgroundColor: C.white, opacity: pressed ? .75 : 1 })}>
      <Text style={{ fontFamily: F.display, fontSize: 17, lineHeight: 23, fontWeight: '600', color: C.greenDark }}>{label}</Text>
      <View aria-hidden style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="chevron-right" size={18} color={C.greenDark} weight={2.6}/></View>
    </Pressable>
    {open && rows.map(({ id, title, learning, home }) => <View key={id} style={{ gap: 4, padding: 14, borderRadius: R.md, backgroundColor: C.paper }}>
      <Text style={{ fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.forest }}>{title}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink }}>{learning}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink }}><Text style={{ fontWeight: '800' }}>Next step at home: </Text>{home}</Text>
    </View>)}
  </View>;
}
