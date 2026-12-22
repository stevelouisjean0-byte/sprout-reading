import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, Text, Pressable, useWindowDimensions } from 'react-native';
import { games, lessons, nextRound, progress, gap, type Game, type Attempt } from './games';
import { Icon, SproutBuddy } from './Artwork';
import { C, F, Heading, Body, Button, IconButton, Label, styles } from './ui';
import { storyCatalog } from './catalog';
import { useReadingVoice } from './useReadingVoice';
import type { Level, PracticeResult } from './types';

type Props = {
  level: Level;
  history: PracticeResult[];
  game: Game;
  speechRate: number;
  close: () => void;
  onComplete: (result: Omit<PracticeResult, 'id' | 'readerId'>) => void;
};

export function GameShelf({ history, open }: { history: PracticeResult[]; open: (game: Game) => void }) {
  const { width, fontScale } = useWindowDimensions();
  const slim = width / fontScale < 365;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {(Object.keys(games) as Game[]).map((key) => {
        const g = games[key],
          { stars } = progress(history, key);
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={g.title + '. ' + g.hint + ' ' + stars + ' stars. Play.'}
            onPress={() => open(key)}
            style={({ pressed }) => ({
              flexBasis: slim ? '100%' : width >= 1000 ? '22%' : '46%',
              flexGrow: 1,
              minWidth: 0,
              padding: 17,
              borderRadius: 18,
              gap: 8,
              backgroundColor: g.color,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View style={styles.between}>
              <Text style={{ fontFamily: F.display, fontSize: 32, color: g.ink }}>{g.mark}</Text>
              <View style={[styles.row, { gap: 4 }]}>
                <Icon name="star" size={16} color={g.ink} />
                <Text style={{ fontSize: 15, color: g.ink }}>{stars}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: F.ui, fontSize: 19, fontWeight: '700', color: g.ink }}>{g.title}</Text>
            <Body style={{ color: g.ink, flexGrow: 1 }}>{g.hint}</Body>
            <View style={[styles.row, { gap: 6 }]}>
              <Icon name="play" size={17} color={g.ink} />
              <Text style={{ color: g.ink, fontWeight: '600', fontSize: 16 }}>Play</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
export function LearningGame({ game, level, history, speechRate, close, onComplete }: Props) {
  const pool = useMemo(() => lessons(game, storyCatalog, level), [game, level]);
  const [round, newRound] = useState(() => nextRound(pool, history, game));
  const [attempts, record] = useState<Attempt[]>([]);
  const [selected, select] = useState('');
  const [challenge, show] = useState(false);
  const [tapped, mark] = useState<number[]>([]);
  const count = tapped.length;
  const [done, finish] = useState(false);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const locked = useRef(false);
  const i = attempts.length;
  const voice = useReadingVoice('game-' + game + '-' + i + '-' + challenge + '-' + done);
  const say = (text: string) => void voice.speak(text, speechRate);
  const g = games[game];
  const q = round[Math.min(i, round.length - 1)];
  const { item, answer, prompt, choices, harder } = q;
  const answered = !!selected;
  const correct = selected === answer;
  const score = attempts.filter((x) => x.right).length;
  const counting = game === 'counting',
    alphabet = game === 'alphabet',
    sight = game === 'sight';
  const intro = alphabet
    ? item.hint
    : counting
      ? 'Tap the stars to count. ' + item.hint + '.'
      : sight
        ? item.word + '. ' + item.example
        : item.word + '. ' + item.hint + ' ' + item.example;
  const instruction = alphabet
    ? prompt + ' ' + item.word + ' as in ' + item.example + '.'
    : sight
      ? prompt + ' ' + item.example
      : counting
        ? prompt + ' Tap each star once.'
        : prompt + ' ' + (harder ? item.hint : item.word);
  const title = alphabet
    ? challenge
      ? harder
        ? item.word.toLowerCase()
        : item.word
      : item.word + ' ' + item.word.toLowerCase()
    : counting
      ? item.word
      : sight && challenge
        ? gap(item)
        : challenge && harder
          ? item.hint
          : item.word;
  const explain = alphabet
    ? item.word + ' and ' + item.word.toLowerCase() + ' go together. ' + item.hint
    : counting
      ? 'There ' + (item.number === 1 ? 'is ' : 'are ') + item.hint + '.'
      : sight
        ? item.example
        : item.word + ' — ' + item.hint;
  const { width } = useWindowDimensions();
  const compact = width < 500;
  const textSize = title.length <= 3 ? 68 : title.length <= 11 ? 41 : 28;
  const back = () => {
    voice.reset();
    close();
  };
  useEffect(() => {
    locked.current = false;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [i, challenge, done, answered]);
  function advance() {
    if (locked.current || !answered || done) return;
    locked.current = true;
    const updated = [...attempts, { key: item.key, right: correct }];
    record(updated);
    show(false);
    mark([]);
    select('');
    if (updated.length === round.length) {
      finish(true);
      onComplete({
        activity: game,
        correct: updated.filter((x) => x.right).length,
        total: updated.length,
        completedAt: new Date().toISOString(),
        attempts: updated,
      });
    }
  }
  function replay() {
    voice.reset();
    newRound(nextRound(pool, history, game));
    record([]);
    finish(false);
  }

  const stars = counting && (
    <View style={{ alignSelf: 'center', width: '100%', maxWidth: 360, gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
        {Array.from({ length: item.number! }, (_, n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={
              tapped.includes(n) ? 'Counted star ' + (tapped.indexOf(n) + 1) : 'Count star ' + (n + 1)
            }
            accessibilityState={{ disabled: tapped.includes(n) }}
            disabled={tapped.includes(n)}
            onPress={() => {
              if (!tapped.includes(n)) {
                mark((old) => (old.includes(n) ? old : [...old, n]));
                say(String(tapped.length + 1));
              }
            }}
            style={{
              width: compact ? 45 : 57,
              height: 54,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: tapped.includes(n) ? g.ink : C.white,
            }}
          >
            {tapped.includes(n) ? (
              <Text style={{ color: 'white', fontWeight: '700', fontSize: 24 }}>{tapped.indexOf(n) + 1}</Text>
            ) : (
              <Icon name="star" size={29} color={g.ink} />
            )}
          </Pressable>
        ))}
      </View>
      <Text
        accessibilityLiveRegion="polite"
        style={{ textAlign: 'center', color: g.ink, fontWeight: '600', fontSize: 17 }}
      >
        {count ? count + ' counted' : 'Tap each star once'}
      </Text>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <View style={{ backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line, padding: 12 }}>
        <View style={[styles.row, { width: '100%', maxWidth: 700, alignSelf: 'center', gap: 12 }]}>
          <IconButton label="Back to practice activities" name="chevron-left" onPress={back} />
          <Text style={{ flex: 1, color: C.ink, fontSize: 18, fontWeight: '600' }}>{g.title}</Text>
          <Icon name="star" color={C.greenDark} size={22} />
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 18, color: C.greenDark }}>
            {score + Number(!!selected && correct)}
          </Text>
        </View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: compact ? 16 : 30, paddingBottom: 40 }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center', gap: 16 }}>
          {done ? (
            <View style={{ gap: 18, alignItems: 'center', paddingTop: 18 }}>
              <SproutBuddy size={120} />
              <Heading>Round complete!</Heading>
              <View style={[styles.row, { gap: 10 }]}>
                {attempts.map((a, n) => (
                  <Icon
                    key={n}
                    name={a.right ? 'star' : 'leaf'}
                    size={32}
                    color={a.right ? '#986000' : C.green}
                  />
                ))}
              </View>
              <Text style={styles.body} accessibilityLiveRegion="polite">
                {score} of {round.length} on your first try.{' '}
                {score === round.length ? 'Every star is yours!' : 'Let’s keep practicing together.'}
              </Text>
              {attempts.some((a) => !a.right) && (
                <BoxReview
                  words={round.filter((_, n) => !attempts[n].right).map((x) => x.item.word)}
                  say={say}
                />
              )}
              <Button label="Play another round" onPress={replay} icon="play" />
              <Button secondary label="Choose another game" onPress={back} />
            </View>
          ) : (
            <>
              <View style={[styles.between, { gap: 8 }]}>
                <Label>
                  {answered ? 'CHECK' : challenge ? 'YOUR TURN' : 'LEARN'} · {i + 1} OF {round.length}
                </Label>
                <View style={[styles.row, { gap: 5 }]}>
                  {round.map((_, n) => (
                    <View
                      key={n}
                      style={{
                        height: 8,
                        width: 19,
                        borderRadius: 5,
                        backgroundColor: n < i ? C.green : n === i ? '#AD7823' : C.line,
                      }}
                    />
                  ))}
                </View>
              </View>
              {answered ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={{ backgroundColor: g.color, borderRadius: 22, padding: 22, gap: 14 }}
                >
                  <Icon name={correct ? 'star' : 'leaf'} color={g.ink} size={40} />
                  <Heading style={{ color: g.ink }}>
                    {correct ? 'You earned a star!' : 'Let’s try that together.'}
                  </Heading>
                  {!correct && <Text style={{ fontSize: 20, color: g.ink }}>The answer is {answer}</Text>}
                  <Text style={{ fontSize: 22, lineHeight: 32, color: g.ink }}>{explain}</Text>
                  <Button secondary label="Hear the answer" icon="volume" onPress={() => say(intro)} />
                </View>
              ) : (
                <>
                  {challenge && <Heading>{prompt}</Heading>}
                  <View
                    style={{
                      backgroundColor: g.color,
                      borderRadius: 22,
                      padding: compact ? 16 : 26,
                      gap: 12,
                      alignItems: 'center',
                    }}
                  >
                    {alphabet && !challenge && (
                      <Text accessible={false} style={{ fontSize: 58 }}>
                        {item.symbol}
                      </Text>
                    )}
                    {(!challenge || !counting) && (
                      <Text
                        accessibilityRole="header"
                        style={{
                          fontFamily: alphabet ? F.ui : F.display,
                          fontSize: textSize,
                          lineHeight: textSize * 1.24,
                          color: g.ink,
                          textAlign: 'center',
                        }}
                      >
                        {title}
                      </Text>
                    )}
                    {stars}
                    {!challenge && (
                      <Text style={{ fontSize: 22, textAlign: 'center', lineHeight: 32, color: g.ink }}>
                        {sight ? item.example : item.hint}
                      </Text>
                    )}
                    {game === 'builder' && (!challenge || !harder) && (
                      <View style={{ borderLeftWidth: 3, borderColor: g.ink, paddingLeft: 12, gap: 6 }}>
                        <Text style={{ fontSize: 18, lineHeight: 27, color: g.ink }}>{item.example}</Text>
                        <Text style={{ fontSize: 15, fontWeight: '600', color: g.ink }}>{item.source}</Text>
                      </View>
                    )}
                    <Button
                      secondary
                      icon="volume"
                      label={challenge ? 'Hear the question' : 'Listen and learn'}
                      onPress={() => say(challenge ? instruction : intro)}
                    />
                  </View>
                  {challenge && (
                    <View style={{ gap: 10, flexDirection: alphabet || counting ? 'row' : 'column' }}>
                      {choices.map((option) => (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={option}
                          key={option}
                          onPress={() => {
                            if (!answered && !locked.current) {
                              locked.current = true;
                              voice.reset();
                              select(option);
                            }
                          }}
                          style={({ pressed }) => ({
                            backgroundColor: pressed ? C.mint : C.white,
                            borderWidth: 1,
                            borderColor: '#94AAA0',
                            padding: 15,
                            borderRadius: 14,
                            flex: alphabet || counting ? 1 : undefined,
                            minHeight: 62,
                            justifyContent: 'center',
                          })}
                        >
                          <Text
                            style={{
                              fontSize: alphabet || counting ? 30 : 20,
                              lineHeight: alphabet || counting ? 38 : 28,
                              color: C.greenDark,
                              textAlign: 'center',
                              fontWeight: '600',
                            }}
                          >
                            {option}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </>
              )}
              {!challenge && (
                <Button
                  label="Try it"
                  icon="play"
                  onPress={() => {
                    mark([]);
                    show(true);
                    voice.reset();
                  }}
                />
              )}
              {answered && (
                <Button
                  label={i + 1 === round.length ? 'See my stars' : 'Next card'}
                  icon="chevron-right"
                  onPress={advance}
                />
              )}
            </>
          )}
          {!!voice.error && (
            <Text style={styles.body} accessibilityLiveRegion="polite">
              {voice.error}
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
function BoxReview({ words, say }: { words: string[]; say: (text: string) => void }) {
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Label>KEEP PRACTICING</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {words.map((w) => (
          <Button key={w} secondary icon="volume" label={w} onPress={() => say(w)} />
        ))}
      </View>
    </View>
  );
}
