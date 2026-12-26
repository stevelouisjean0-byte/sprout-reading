import React, { useMemo } from 'react';
import { View } from 'react-native';
import { instructionalProfile } from './instructional-profile';
import type { PracticeResult, Reader, SavedWord, Session, Story } from './types';
import { Body, C, F, Heading, R, Text } from './ui';

type Props = { reader: Reader; sessions: Session[]; practices: PracticeResult[]; words: SavedWord[]; stories: Story[] };
const several = (count: number, one: string, many = one + 's') => `${count} ${count === 1 ? one : many}`;

/** The reader's profile for a grown-up: one next step with its reason, then the saved work behind it. */
export function ProfileCard({ reader, sessions, practices, words, stories }: Props) {
  const p = useMemo(() => instructionalProfile(reader, sessions, practices, words, stories), [reader, sessions, practices, words, stories]);
  const { questions, lessons, vocabulary } = p;
  const rows: [string, string][] = [
    ...(questions.total ? [['Story questions', `${questions.correct} of ${questions.total} first answers right in the last ${several(questions.stories, 'story', 'stories')}`
      + (questions.earlier ? `. In the stories before, ${questions.earlier.correct} of ${questions.earlier.total}` : '') + '.'] as [string, string]] : []),
    ...(questions.missed.length ? [['Questions to talk about', questions.missed.map(m => `${m.title}: ${m.question}`).join(' · ')] as [string, string]] : []),
    ...(lessons.carried.length ? [['Word lessons that carried over on paper', lessons.carried.join(' · ')] as [string, string]] : []),
    ...(lessons.learning.length ? [['Word lessons in progress', lessons.learning.join(' · ')] as [string, string]] : []),
    ...(lessons.revisit.length ? [['Word lessons to check again', lessons.revisit.join(' · ')] as [string, string]] : []),
    ...p.skills.map(skill => ['Practice: ' + skill.name, `${skill.correct} of ${skill.total} first tries right in the latest rounds`
      + (skill.review.length ? '. Revisit together: ' + skill.review.join(' · ') : '') + '.'] as [string, string]),
    ...p.patterns.map(pattern => ['Reading out loud: ' + pattern.title, `${pattern.words.join(' · ')}. These words to visit again share one pattern.`] as [string, string]),
    ...(p.heard.length ? [['Reading out loud: words to visit again', p.heard.map(w => w.times > 1 ? `${w.word} (${w.times} readings)` : w.word).join(' · ')] as [string, string]] : []),
    ...(vocabulary.practicing.length || vocabulary.known ? [['Saved words', `${several(vocabulary.practicing.length, 'word')} to practice, ${vocabulary.known} marked known.`] as [string, string]] : []),
  ];
  return <View style={{ gap: 12 }}>
    <Heading style={{ fontSize: 22, lineHeight: 28 }}>Reading profile for {reader.name}</Heading>
    <Body>One picture from all the work saved on this device. It describes practice. It is not a reading level, a grade or a diagnosis.</Body>
    <View accessible accessibilityLabel={`Next step. ${p.next.text} Why: ${p.next.because}`} style={{ gap: 6, padding: 14, borderRadius: R.md, backgroundColor: C.mint }}>
      <Text style={{ fontSize: 13, lineHeight: 18, fontWeight: '800', color: C.greenDark }}>NEXT STEP</Text>
      <Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 27, color: C.forest }}>{p.next.text}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink }}>Why: {p.next.because}</Text>
    </View>
    {rows.map(([title, text]) => <View key={title} style={{ gap: 4, padding: 14, borderRadius: R.md, backgroundColor: C.paper }}>
      <Text style={{ fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.forest }}>{title}</Text>
      <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink }}>{text}</Text>
    </View>)}
    {(p.heard.length > 0 || p.patterns.length > 0) && <Body style={{ color: C.muted }}>Words from reading out loud come from what this device heard. It can mishear a quiet voice, an accent or a home language, so they are words to try again, never mistakes. They never choose the next step.</Body>}
  </View>;
}
