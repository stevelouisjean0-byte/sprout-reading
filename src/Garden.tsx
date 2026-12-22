import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, View } from 'react-native';
import Svg, { Path, Ellipse, Circle, G, Rect } from 'react-native-svg';
import { Body, Button, C, F, Heading, Label, R, Text, BuddyBadge } from './ui';
import { checks, garden, suggestedGroup, skillReport } from './growth';
import type { Level, PracticeResult, Story } from './types';

export function HappyBuddy({ size = 76, still = false }: { size?: number; still?: boolean }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    let live = true;
    const stop = () => {
      y.stopAnimation();
      y.setValue(0);
    };
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduce) => {
      if (reduce) stop();
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!live || reduce) return;
        Animated.sequence(
          [-9, 0, -4, 0].map((toValue) => Animated.timing(y, { toValue, duration: 180, useNativeDriver: false })),
        ).start();
      })
      .catch(() => {});
    return () => {
      live = false;
      listener?.remove();
      stop();
    };
  }, [still, y]);
  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      <BuddyBadge size={size} />
    </Animated.View>
  );
}
const flowers = ['#FFBE30', '#F07856', '#FFFAEA', '#95ABFF', '#FF93B4', '#FFCC49'];
export function Meadow({ growth }: { growth: number }) {
  const bed = growth === 0 ? 0 : Math.floor((growth - 1) / 18);
  const points = growth - bed * 18;
  return (
    <Svg width="100%" height="144" viewBox="0 0 340 144" preserveAspectRatio="xMidYMid meet" accessible={false}>
      <Rect width="340" height="144" rx="22" fill="#CDEDEB" />
      <Circle cx="280" cy="37" r="23" fill="#FFE284" />
      <Path
        d="M25 39q0-11 15-10q9-26 32-8q5 4 5 9q20-1 19 9Z M143 27q0-8 10-8q13-18 25 0q14-2 14 8Z"
        fill="#F9FFFB"
      />
      <Path d="M0 91Q60 36 147 85T340 68V119Q340 144 315 144H24Q0 144 0 120Z" fill="#8BCF9C" />
      <Path d="M0 109Q83 119 167 88T340 98V122Q340 144 318 144H22Q0 144 0 122Z" fill="#51A671" />
      {flowers.map((_, i) => {
        const n = Math.min(3, Math.max(0, points - i * 3)),
          h = n === 3 ? 52 + (i % 3) * 10 : n * 15;
        return (
          <G key={i} transform={`translate(${39 + i * 52} ${121 - (i % 2) * 8})`}>
            <Ellipse rx="21" ry="6" fill="#297E58" />
            {n === 0 ? (
              <Ellipse cy="-2" rx="6" ry="4" fill="#F2D291" />
            ) : (
              <>
                <Path d={`M0 0Q-3 ${-h / 2} 0 ${-h}`} stroke="#13583F" strokeWidth="4" fill="none" />
                <Path d="M0-5Q-18-4-19-23Q-3-23 0-5Z" fill="#105D42" />
                <Path d="M0-10Q3-30 20-29Q19-12 0-10Z" fill="#CEF18D" />
                {n === 2 && <Ellipse cy={-h} rx="7" ry="10" fill="#FDF2B1" />}
                {n === 3 && (
                  <G transform={`translate(0 ${-h})`}>
                    {[0, 60, 120, 180, 240, 300].map((a) => (
                      <Ellipse
                        key={a}
                        cy="-11"
                        rx="7"
                        ry="11"
                        fill={flowers[(i + bed) % 6]}
                        transform={`rotate(${a})`}
                      />
                    ))}
                    <Circle r="8" fill="#854527" />
                    <Circle r="4" fill="#FFD967" />
                  </G>
                )}
              </>
            )}
          </G>
        );
      })}
    </Svg>
  );
}
export function Garden({
  stats,
  compact = false,
  open,
}: {
  stats: ReturnType<typeof garden>;
  compact?: boolean;
  open: () => void;
}) {
  const [details, setDetails] = useState(false);
  const { paperSteps } = stats;
  const next = stats.next === 1 ? 'One more step to a flower!' : stats.next + ' steps to the next flower';
  return (
    <View style={{ backgroundColor: C.forest, borderRadius: R.lg, padding: 18, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Label style={{ color: C.mintDeep }}>MY READING GARDEN</Label>
          <Heading style={{ fontSize: 23, lineHeight: 29, color: C.white }}>
            {stats.growth ? next : 'Plant your first seed'}
          </Heading>
        </View>
        <HappyBuddy size={58} />
      </View>
      {!compact && <Meadow growth={stats.growth} />}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              height: 8,
              flex: 1,
              borderRadius: 5,
              backgroundColor: i < stats.growth % 3 ? C.sun : '#488163',
            }}
          />
        ))}
      </View>
      <Text style={{ fontSize: 16, fontWeight: '700', color: C.white }}>
        {stats.blooms} {stats.blooms === 1 ? 'flower' : 'flowers'} · {stats.growth}{' '}
        {stats.growth === 1 ? 'step' : 'steps'}
      </Text>
      {compact ? (
        <Button secondary small label="Visit my garden" onPress={open} />
      ) : (
        <>
          <Text style={{ fontSize: 16, lineHeight: 24, color: C.mint }}>
            {stats.leaves} stories finished · {stats.rounds} rounds played · {stats.drops} words marked known
            {paperSteps > 0 && ` · ${paperSteps} paper ${paperSteps === 1 ? 'step' : 'steps'}`}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={details ? 'Hide growing tips' : 'How does my garden grow?'}
            accessibilityState={{ expanded: details }}
            onPress={() => setDetails(!details)}
            style={{ justifyContent: 'center', minHeight: 44 }}
          >
            <Text style={{ color: C.sun, fontWeight: '800', fontSize: 16 }}>
              {details ? 'Hide growing tips' : 'How does my garden grow?'}
            </Text>
          </Pressable>
          {details && (
            <Body style={{ color: C.white }}>
              Finish a story, a practice round or a paper activity for a step. Each saved word marked known adds a step while you
              know it. Every three steps grow a flower. After six flowers you start a new patch. You can take days
              off.
            </Body>
          )}
          <Button small sunny label="Practice together" onPress={open} />
        </>
      )}
    </View>
  );
}

export function CheckIn({ apply }: { apply: (level: Level) => void }) {
  const [index, setIndex] = useState(-1),
    [scores, setScores] = useState<number[]>([]);
  const [applied, setApplied] = useState<Level>();
  function reset() {
    setIndex(-1);
    setScores([]);
  }
  const current = checks[Math.floor(index / 2)],
    step = index % 2;
  if (index < 0)
    return (
      <View style={{ gap: 8 }}>
        <Heading style={{ fontSize: 22, lineHeight: 28 }}>Find a starting point</Heading>
        <Body>
          {applied
            ? 'Reading group set to ' + applied + '.'
            : 'Together, try up to three tiny passages. Let your reader read and answer. Stop whenever you like. This is a suggestion, not a grade.'}
        </Body>
        <Button
          secondary
          label={applied ? 'Try the check-in again' : 'Start reading check-in'}
          onPress={() => {
            setApplied(undefined);
            setIndex(0);
          }}
        />
      </View>
    );
  if (!current) {
    const group = suggestedGroup(scores);
    return (
      <View style={{ gap: 10 }}>
        <Heading>Try {group}</Heading>
        <Body>{scores.map((v, i) => 'Passage ' + (i + 1) + ' · ' + v + '/2').join('     ')}</Body>
        <Body>
          {scores[0] < 2
            ? 'Begin with Little books in Practice. Read a line together, then try a short story.'
            : group === 'Growing'
              ? 'Try a longer story and talk about why a character acts.'
              : group === 'Stretching'
                ? 'Try a story with clues to put together.'
                : 'Try a short story and talk about what happened.'}{' '}
          Your choice applies to this reader only.
        </Body>
        <Button
          label={'Use ' + group}
          onPress={() => {
            apply(group);
            setApplied(group);
            reset();
          }}
        />
        <Button quiet label="Keep current group" onPress={reset} />
      </View>
    );
  }
  const [q, ...choices] = current.prompts[step];
  return (
    <View style={{ gap: 10 }}>
      <Label>
        PASSAGE {Math.floor(index / 2) + 1} · QUESTION {step + 1} OF 2
      </Label>
      <Text style={{ fontSize: 22, lineHeight: 34, color: C.ink }}>{current.passage}</Text>
      <Heading style={{ fontSize: 20 }}>{q}</Heading>
      {choices.map((c, i) => (
        <Button
          key={q + c}
          secondary
          label={c}
          onPress={() => {
            const result = [...scores],
              part = Math.floor(index / 2);
            result[part] = (result[part] ?? 0) + Number(i === current.answers[step]);
            setScores(result);
            setIndex(step === 1 && result[part] < 2 ? checks.length * 2 : index + 1);
          }}
        />
      ))}
      <Button quiet label="Stop check-in" onPress={reset} />
    </View>
  );
}

export function SkillReport({ history, stories }: { history: PracticeResult[]; stories: Story[] }) {
  const rows = skillReport(history, stories);
  if (!rows.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <Heading style={{ fontSize: 22, lineHeight: 28 }}>Skills to practice</Heading>
      <Body>
        First tries in the latest three rounds per skill, compared with up to three earlier rounds. A right answer
        clears an item from review.
      </Body>
      {rows.map((r) => (
        <View key={r.name} style={{ gap: 5, padding: 14, backgroundColor: C.paper, borderRadius: R.md }}>
          <Text style={{ fontFamily: F.display, fontSize: 19, color: C.forest }}>{r.name}</Text>
          <Text style={{ fontSize: 16, color: C.ink }}>
            {r.correct}/{r.total} correct{r.outOf ? ' · Earlier ' + r.prior + '/' + r.outOf : ''}
          </Text>
          <View style={{ backgroundColor: C.line, borderRadius: 6, height: 8 }}>
            <View
              style={{
                backgroundColor: C.green,
                borderRadius: 6,
                width: `${(100 * r.correct) / r.total}%`,
                height: 8,
              }}
            />
          </View>
          {!!r.review.length && (
            <Body style={{ color: C.coralInk }}>Revisit together · {r.review.join(' · ')}</Body>
          )}
        </View>
      ))}
    </View>
  );
}
