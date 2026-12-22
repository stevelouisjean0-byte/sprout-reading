import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Body, Button, C, Chip, F, Heading, IconButton, Label, R, Text, styles } from './ui';
import { HappyBuddy } from './Garden';
import { activities, littleBooks, selectRound, topics, type Topic, type Challenge } from './growth';
import type { PracticeResult, SavedWord } from './types';
import { useReadingVoice } from './useReadingVoice';
import { Icon } from './Artwork';

const cards = [
  ['blend', 'Aa', 'Read 20 tiny tales and build words.', C.mint, C.greenDark],
  ['tens', '20', 'Count two frames of seeds.', C.sunTint, C.sunInk],
  ['patterns', '…', 'Spot the jumps, up and down.', C.skyTint, C.skyInk],
  ['sums', '+', 'Join two groups of seeds.', C.coralTint, C.coralInk],
  ['review', 'W', 'Recall words from your shelf.', C.sand, C.ink],
] as const;
export function WorkshopShelf({ open, history }: { open: (topic: Topic) => void; history: PracticeResult[] }) {
  return (
    <View style={{ gap: 12 }}>
      <Heading style={{ fontSize: 25, lineHeight: 31 }}>Explore at your pace</Heading>
      {cards.map(([id, mark, detail, bg, color]) => {
        const seen = new Set(
          history.filter((p) => p.activity === id).flatMap((p) => p.attempts?.map((a) => a.key) ?? []),
        );
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={topics[id]}
            onPress={() => open(id)}
            style={({ pressed }) => ({
              backgroundColor: bg,
              borderRadius: R.lg,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              opacity: pressed ? 0.76 : 1,
            })}
          >
            <View
              style={{
                width: 54,
                height: 54,
                backgroundColor: C.white,
                borderRadius: R.md,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: F.display, fontSize: 26, color, fontWeight: '600' }}>{mark}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: F.display, color, fontSize: 21, fontWeight: '600' }}>{topics[id]}</Text>
              <Body style={{ fontSize: 16, color, lineHeight: 22 }}>{detail}</Body>
              {id === 'blend' && seen.size > 0 && (
                <Text style={{ color, fontSize: 15 }}>{seen.size} of 20 explored</Text>
              )}
            </View>
            <Icon name="chevron-right" size={20} color={color} />
          </Pressable>
        );
      })}
    </View>
  );
}
const ayuda: Record<Topic, string> = {
  blend: 'Escucha la palabra en inglés. ¿Qué vocal falta?',
  tens: 'Cuenta las semillas. Cada cuadro lleno tiene diez.',
  sums: 'Suma las semillas de los dos colores.',
  patterns: '¿Qué número sigue? Observa cuánto cambia cada vez.',
  review: 'Elige la palabra en inglés que corresponde a la definición.',
};
function Frames({ q }: { q: Challenge }) {
  const parts = q.display.split(' + '),
    a = q.count ?? Number(parts[0]),
    b = q.count ? 0 : parseInt(parts[1]);
  return (
    <View
      accessible
      accessibilityLabel={
        q.count ? 'Ten seeds and ' + (a - 10) + ' more' : a + ' green seeds and ' + b + ' orange seeds'
      }
      style={{ gap: 10, alignSelf: 'center', width: '100%', maxWidth: 245 }}
    >
      {Array.from({ length: q.count ? 2 : 1 }, (_, k) => (
        <View
          key={k}
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            borderWidth: 2,
            borderRadius: 12,
            overflow: 'hidden',
            borderColor: C.lineDark,
          }}
        >
          {Array.from({ length: 10 }, (_, j) => {
            const i = k * 10 + j;
            return (
              <View
                key={j}
                style={{
                  width: '20%',
                  aspectRatio: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: C.white,
                  borderWidth: 0.6,
                  borderColor: C.line,
                }}
              >
                {i < a + b && (
                  <View
                    style={{
                      width: '61%',
                      aspectRatio: 1,
                      borderTopLeftRadius: 22,
                      borderBottomRightRadius: 22,
                      borderTopRightRadius: 7,
                      borderBottomLeftRadius: 7,
                      backgroundColor: i < a ? C.green : C.coral,
                    }}
                  />
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
type Props = {
  topic: Topic;
  history: PracticeResult[];
  words: SavedWord[];
  close: () => void;
  rate: number;
  quiet?: boolean;
  spanish?: boolean;
  onComplete: (p: Omit<PracticeResult, 'readerId' | 'id'>) => void;
};
export function Workshop({ topic, history, words, close, rate, quiet, spanish, onComplete }: Props) {
  const [round, setRound] = useState<Challenge[]>([]);
  const [index, setIndex] = useState(0),
    [chosen, pick] = useState('');
  const [log, setLog] = useState<{ key: string; right: boolean }[]>([]);
  const [es, setEs] = useState(!!spanish);
  const [showList, browse] = useState(false);
  const [done, finish] = useState(false);
  const [selectedWord, selectWord] = useState(-1);
  const scroller = useRef<React.ElementRef<typeof ScrollView>>(null),
    locked = useRef(false);
  const voice = useReadingVoice('workshop-' + topic + '-' + index + '-' + done);
  const say = (s: string | string[]) => void voice.speak(s, rate);
  const q = round[index],
    book = q?.book;
  const right = log.filter((a) => a.right).length;
  const blend = topic === 'blend';
  const known = new Set(
    history.filter((p) => p.activity === 'blend').flatMap((p) => p.attempts?.map((a) => a.key) ?? []),
  );
  const eligible =
    topic !== 'review' ||
    words.some(
      (w) =>
        !w.mastered &&
        words.some(
          (other) => other.definition !== w.definition && other.word.toLowerCase() !== w.word.toLowerCase(),
        ),
    );
  function start(key?: string) {
    const batch = selectRound(activities(topic, words), history, topic, key);
    if (!batch.length) return;
    setRound(key ? batch.slice(0, 1) : batch);
    setIndex(0);
    setLog([]);
    pick('');
    browse(false);
    finish(false);
    selectWord(-1);
    voice.reset();
  }
  useEffect(() => {
    locked.current = false;
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [index, done, round, showList, chosen]);
  function advance() {
    if (locked.current || !chosen) return;
    locked.current = true;
    voice.reset();
    selectWord(-1);
    if (index + 1 < round.length) {
      setIndex(index + 1);
      pick('');
      return;
    }
    onComplete({
      activity: topic,
      correct: right,
      total: log.length,
      attempts: log,
      completedAt: new Date().toISOString(),
    });
    finish(true);
  }
  const prompt = es
    ? q?.book && q.display.startsWith('_')
      ? '¿Con qué letra empieza la palabra?'
      : ayuda[topic]
    : q?.prompt;
  const title = topics[topic];
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <View
        style={{
          ...styles.between,
          paddingVertical: 10,
          paddingHorizontal: 16,
          gap: 10,
          backgroundColor: C.white,
        }}
      >
        <IconButton
          label="Back to practice activities"
          name="chevron-left"
          onPress={() => {
            voice.reset();
            close();
          }}
        />
        <Text style={{ flex: 1, color: C.ink, fontFamily: F.display, fontWeight: '600', fontSize: 21 }}>
          {title}
        </Text>
        <Chip
          label={es ? 'English' : 'Español'}
          onPress={() => {
            voice.reset();
            setEs(!es);
          }}
        />
      </View>
      <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', gap: 14 }}>
          {!q ? (
            <>
              {!showList && (
                <View style={{ alignItems: 'center', gap: 14, paddingVertical: 12 }}>
                  <HappyBuddy size={104} still={quiet} />
                  <Heading>{blend ? 'A story in a word' : title}</Heading>
                  <Body style={{ textAlign: 'center' }}>
                    {!eligible
                      ? 'Save two different words from stories and keep at least one marked Learning to make your own quiz.'
                      : es
                        ? ayuda[topic]
                        : blend
                          ? 'Listen for a sound, complete a word and read its little story together.'
                          : 'Try a short round. Tap the speaker for a clue or read at your own pace.'}
                  </Body>
                </View>
              )}
              {eligible && !showList && (
                <Button label={es ? 'Empezar' : 'Start a round'} icon="play" onPress={() => start()} />
              )}
              {!eligible && <Button label="Back to Practice" secondary onPress={close} />}
              {blend && (
                <>
                  <Button
                    secondary
                    label={showList ? 'Back to rounds' : 'Choose a little book'}
                    onPress={() => browse(!showList)}
                  />
                  {showList &&
                    ['a', 'e', 'i', 'o', 'u'].map((v) => (
                      <View key={v} style={{ gap: 8 }}>
                        <Label>SHORT {v.toUpperCase()}</Label>
                        {littleBooks
                          .filter((b) => b.word[1] === v)
                          .map((b) => (
                            <Button
                              key={b.word}
                              secondary
                              icon={known.has(b.word) ? 'check' : 'book'}
                              label={b.title + ' · ' + b.word}
                              onPress={() => start(b.word)}
                            />
                          ))}
                      </View>
                    ))}
                </>
              )}
            </>
          ) : done ? (
            <View style={{ gap: 16, alignItems: 'stretch', paddingVertical: 20 }}>
              <View style={{ alignSelf: 'center' }}>
                <HappyBuddy size={110} still={quiet} />
              </View>
              <Heading style={{ textAlign: 'center' }}>{es ? '¡Lo lograste!' : 'You finished the round!'}</Heading>
              <Body style={{ textAlign: 'center' }}>
                {right} of {log.length} right on the first try.{!quiet ? ' Your garden grew one step.' : ''}
              </Body>
              {log.some((x) => !x.right) && (
                <View style={[styles.card, { padding: 15, gap: 8 }]}>
                  <Label>TRY TOGETHER</Label>
                  {round
                    .filter((_, i) => !log[i].right)
                    .map((c) => (
                      <Body key={c.key}>{c.clue}</Body>
                    ))}
                </View>
              )}
              <Button label="Play another round" onPress={() => start()} />
              {blend && (
                <Button
                  secondary
                  label="Choose a little book"
                  onPress={() => {
                    setRound([]);
                    browse(true);
                  }}
                />
              )}
              <Button quiet label="Back to Practice" onPress={close} />
            </View>
          ) : (
            <>
              <View style={[styles.between, { gap: 10 }]}>
                <Label>
                  {index + 1} OF {round.length}
                </Label>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {round.map((c, i) => (
                    <View
                      key={c.key}
                      style={{
                        width: 23,
                        height: 8,
                        borderRadius: 5,
                        backgroundColor: i <= index ? C.green : C.line,
                      }}
                    />
                  ))}
                </View>
              </View>
              <View style={[styles.card, { padding: 18, gap: 14 }]}>
                {!chosen ? (
                  <>
                    <Heading style={{ fontSize: 23, lineHeight: 30 }}>{prompt}</Heading>
                    {es && (
                      <Button
                        secondary
                        small
                        icon="volume"
                        label="Escuchar instrucciones"
                        onPress={() => void voice.speak(prompt, rate, 'es-US')}
                      />
                    )}
                    {!!q.display && (
                      <Text
                        style={{
                          fontFamily: F.display,
                          fontWeight: '600',
                          fontSize: topic === 'review' ? 23 : 32,
                          textAlign: 'center',
                          color: C.forest,
                        }}
                      >
                        {q.display}
                      </Text>
                    )}
                    {(topic === 'sums' || topic === 'tens') && <Frames q={q} />}
                    {book && (
                      <Body>
                        {es
                          ? 'Escucha la palabra y elige una letra.'
                          : 'Listen for the word, then choose a letter.'}
                      </Body>
                    )}
                    {book && (
                      <Body style={{ fontSize: 20, lineHeight: 30 }}>
                        {book.text.replace(new RegExp('\\b' + book.word + '\\b', 'gi'), q.display)}
                      </Body>
                    )}
                    <Button
                      secondary
                      icon="volume"
                      label={book ? 'Hear the word' : 'Hear the question'}
                      onPress={() =>
                        say(
                          book
                            ? book.word + '. ' + book.text
                            : topic === 'review' ? [q.prompt, q.display] : q.prompt +
                                ' ' +
                                q.display.replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/   /g, ', '),
                        )
                      }
                    />
                    <View
                      style={{ flexDirection: topic === 'review' ? 'column' : 'row', gap: 9, flexWrap: 'wrap' }}
                    >
                      {q.options.map((o) => (
                        <Button
                          key={o}
                          label={o}
                          style={topic === 'review' ? {} : { flex: 1, minWidth: 62, paddingHorizontal: 8 }}
                          onPress={() => {
                            if (locked.current) return;
                            locked.current = true;
                            voice.reset();
                            pick(o);
                            setLog([...log, { key: q.key, right: o === q.answer }]);
                          }}
                        />
                      ))}
                    </View>
                  </>
                ) : (
                  <>
                    <Text
                      accessibilityLiveRegion="polite"
                      style={{ color: C.forest, fontSize: 20, fontFamily: F.display, fontWeight: '600' }}
                    >
                      {chosen === q.answer
                        ? es
                          ? '¡Muy bien!'
                          : 'You got it!'
                        : es
                          ? 'Vamos a practicar.'
                          : 'Let’s try it together.'}
                    </Text>
                    {book ? (
                      <>
                        <View
                          style={{ flexDirection: 'row', gap: 5, justifyContent: 'center', alignItems: 'center' }}
                        >
                          {[book.word[0], book.word.slice(1)].map((s, i) => (
                            <Text
                              key={i}
                              style={{
                                backgroundColor: i ? C.sunTint : C.mint,
                                color: C.ink,
                                padding: 12,
                                borderRadius: 12,
                                fontSize: 36,
                                fontFamily: F.display,
                              }}
                            >
                              {s}
                            </Text>
                          ))}
                        </View>
                        <Body>
                          {q.clue}
                          {es ? ' · ' + book.spanish : ''}
                        </Body>
                        <Button
                          small
                          secondary
                          label="Compare two words"
                          icon="volume"
                          onPress={() =>
                            say(book.word + '. ' + book.contrast + '. ' + book.example + ' ' + book.word + '.')
                          }
                        />
                        <Heading style={{ fontSize: 23 }}>{book.title}</Heading>
                        <Text style={{ fontSize: 23, lineHeight: 35, color: C.ink }}>
                          {book.text.split(' ').map((w, i) => (
                            <Text
                              accessibilityRole="button"
                              accessibilityLabel={'Hear ' + w}
                              key={i}
                              style={{
                                backgroundColor:
                                  selectedWord === i
                                    ? C.sun
                                    : w.toLowerCase().replace(/[^a-z]/g, '') === book.word
                                      ? C.mint
                                      : 'transparent',
                              }}
                              onPress={() => {
                                selectWord(i);
                                say(w);
                              }}
                            >
                              {w + ' '}
                            </Text>
                          ))}
                        </Text>
                        <Body>Tap a word to hear it.</Body>
                      </>
                    ) : (
                      <Body>{q.clue}</Body>
                    )}
                    <Button
                      secondary
                      icon="volume"
                      label={book ? 'Read together' : 'Hear the answer'}
                      onPress={() => {
                        selectWord(-1);
                        say(book ? book.word + '. ' + book.text : topic === 'review' ? [q.answer, q.clue.slice(q.answer.length + 3)] : q.clue);
                      }}
                    />
                    <Button label={index + 1 === round.length ? 'Finish round' : 'Next card'} onPress={advance} />
                  </>
                )}
                {!!voice.error && <Body>{voice.error}</Body>}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
