import React from 'react';
import { View } from 'react-native';
import { activityGuide, activityIds, homeLine, learningLine, type ActivityId, type GuideLanguage } from './activity-guide';
import { Icon } from './Artwork';
import { Body, C, F, Heading, R, Text } from './ui';

/** One line on an activity's start page that says what the child is learning. Nothing is shown when the line may not be. */
export function LearningGoal({ id, language = 'en', color = C.forest }: { id: ActivityId; language?: GuideLanguage; color?: string }) {
  const line = learningLine(id, language);
  if (!line) return null;
  return <View accessible accessibilityRole="text" accessibilityLabel={line} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
    <View aria-hidden style={{ marginTop: 3 }}><Icon name="leaf" size={18} color={color} weight={2.4}/></View>
    <Text style={{ flex: 1, fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '700', color }}>{line}</Text>
  </View>;
}

/** For the grown-up area: what each activity teaches and one thing to do next, away from the screen. */
export function ActivityGuide({ language = 'en' }: { language?: GuideLanguage }) {
  const rows = activityIds.flatMap(id => { const learning = learningLine(id, language), home = homeLine(id, language); return learning && home ? [{ id, title: activityGuide[id].title[language], learning, home }] : []; });
  if (!rows.length) return null;
  return <View style={{ gap: 12 }}>
    <Heading style={{ fontSize: 22, lineHeight: 28 }}>What each activity teaches</Heading>
    <Body>One line for the reader and one next step for you, away from the screen.</Body>
    {rows.map(({ id, title, learning, home }) => <View key={id} style={{ gap: 4, padding: 14, borderRadius: R.md, backgroundColor: C.paper }}>
      <Text style={{ fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.forest }}>{title}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink }}>{learning}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink }}><Text style={{ fontWeight: '800' }}>Next step at home: </Text>{home}</Text>
    </View>)}
  </View>;
}
