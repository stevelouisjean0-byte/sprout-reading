import React, { useEffect, useRef, useState } from 'react';
import { LearningGoal, WorkedExample } from './LearningGoal';
import { Pressable, ScrollView, View } from 'react-native';
import { Body, Button, C, Chip, F, Heading, IconButton, Label, R, Text, styles } from './ui';
import { HappyBuddy } from './Garden';
import { coachFor, roundLines, coachLines, praise, tryAgain, why } from './coach';
import { CoachBubble, CoachFace } from './CoachBubble';
import { activities, littleBooks, selectRound, topics, type Topic, type Challenge, firstClue } from './growth';
import type { PracticeResult, SavedWord } from './types';
import { useOpeningLine, useReadingVoice } from './useReadingVoice';
import { exerciseLine } from './book-labels';
import { againLines, canTry, helpFor, noTries, tryAnswer } from './tries';
import { Icon } from './Artwork';
import { recordedPrompt, wordClips } from './spoken-library';
import { useRoom } from './useRoom';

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
            accessibilityLabel={`${topics[id]}. ${exerciseLine(id)}. ${detail}${id === 'blend' && seen.size > 0 ? ` ${seen.size} of 20 explored.` : ''}`}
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
              <Text aria-hidden style={{ fontFamily: F.display, fontSize: 26, color, fontWeight: '600' }}>{mark}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: F.display, color, fontSize: 21, fontWeight: '600' }}>{topics[id]}</Text>
              <Text style={{ fontSize: 13, lineHeight: 18, color }}>{exerciseLine(id)}</Text>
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
    [tries, setTries] = useState(noTries<string>);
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
  const found = tries.found, help = helpFor(tries);
  const blend = topic === 'blend';
  const known = new Set(
    history.filter((p) => p.activity === 'blend').flatMap((p) => p.attempts?.map((a) => a.key) ?? []),
  );
  const eligible = topic !== 'review' || activities(topic, words).length > 0;
  function start(key?: string) {
    const batch = selectRound(activities(topic, words), history, topic, key);
    if (!batch.length) return;
    setRound(key ? batch.slice(0, 1) : batch);
    setIndex(0);
    setLog([]);
    setTries(noTries<string>());
    browse(false);
    finish(false);
    selectWord(-1);
    voice.reset();
  }
  useEffect(() => {
    locked.current = false;
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [index, done, round, showList, tries]);
  function advance() {
    if (locked.current || !found) return;
    locked.current = true;
    voice.reset();
    selectWord(-1);
    if (index + 1 < round.length) {
      setIndex(index + 1);
      setTries(noTries<string>());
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
  const question = !q ? '' : q.own ? q.prompt : topic === 'review' ? [q.prompt, q.display]
    : q.prompt + ' ' + q.display.replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/   /g, ', ');
  const title = topics[topic], coach = coachFor[topic];
  // A short phone: the finish page is drawn closer, and its buttons sit under the page.
  const room = useRoom().height, short = room < 740;
  const again = !q || (help !== 'clue' && help !== 'show') ? undefined
    : help === 'clue' ? (es ? 'Inténtalo otra vez. Aquí tienes una pista.' : 'Try again. ' + why[topic] + ' ' + firstClue(q))
      : es ? 'Inténtalo otra vez. La respuesta es ' + q.answer + '. Tócala para seguir.' : 'Try again. ' + againLines.tap(q.answer);
  // The coach says the direction as the start page opens.
  const startLine = topic === 'blend' ? coachLines.blendStart : roundLines[topic];
  useOpeningLine(voice, 'start', startLine, rate, !q && eligible && !showList && !es);
  // A little book is heard as its word and its story, so the sound is there to find.
  const card = book ? [coachLines.blend, book.word + '. ' + book.text] : [question].flat();
  const opening = help === 'clue' ? [tryAgain, why[topic], ...card] : help === 'show' ? [againLines.show, ...card] : card;
  useOpeningLine(voice, [index, tries.missed.length, done, !!q].join(), opening, rate, !!q && !done && !found && !es);
  // The word, then its sentence from the story's own narration.
  const ownClips = q?.own ? wordClips(q.answer, q.own.storyId, q.own.sentence) : [];
  const cheer = againLines.found;
  const answerLine = !q || q.own ? [] : book ? [book.word + '. ' + book.text] : topic === 'review' ? [q.answer, q.clue.slice(q.answer.length + 3)] : [q.clue];
  // A saved word from a family story may have no recording. The cheer is still heard.
  useOpeningLine(voice, ['found', index, found].join(), recordedPrompt(answerLine).length ? [cheer, ...answerLine] : cheer, rate, !!q && !done && found && !es);
  useOpeningLine(voice, 'done', praise.finished, rate, !!q && done && !es);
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
      <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, paddingBottom: q && (done || found) ? 16 : 48 }}>
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', gap: 14 }}>
          {!q ? (
            <>
              {!showList && (
                <View style={{ gap: 16, paddingVertical: 12 }}>
                  <Heading>{blend ? 'A story in a word' : title}</Heading>
                  <LearningGoal id={topic} language={es ? 'es' : 'en'} />
                  {eligible && <WorkedExample id={topic} language={es ? 'es' : 'en'} open />}
                  {eligible ? (
                    <CoachBubble coach={coach} voice={voice} rate={rate} language={es ? 'es-US' : undefined}
                      text={es ? ayuda[topic] : startLine} />
                  ) : (
                    <CoachBubble coach={coach} text="Save two different words from stories and keep at least one marked Learning to make your own quiz." />
                  )}
                  {eligible && !es && !blend && <Body>Try a short round. Tap the speaker for a clue or read at your own pace.</Body>}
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
            <View style={{ gap: short ? 12 : 16, alignItems: 'stretch', paddingVertical: short ? 6 : 20 }}>
              <View style={{ alignSelf: 'center' }}>
                <HappyBuddy still={quiet}><CoachFace coach={coach} size={short ? 84 : 118} /></HappyBuddy>
              </View>
              <Heading style={{ textAlign: 'center' }}>{es ? '¡Lo lograste!' : praise.finished}</Heading>
              <Body style={{ textAlign: 'center' }}>
                {right} of {log.length} right on the first try.{!quiet ? ' Your garden grew one step.' : ''}
              </Body>
              {log.some((x) => !x.right) && (
                <View style={[styles.card, { padding: room < 800 ? 13 : 15, gap: room < 800 ? 6 : 8 }]}>
                  <Label>TRY TOGETHER</Label>
                  {round
                    .filter((_, i) => !log[i].right)
                    .map((c) => (
                      <Body key={c.key} style={room < 800 ? { fontSize: 15, lineHeight: 21, color: C.ink } : undefined}>{c.clue}</Body>
                    ))}
                </View>
              )}
              <Button quiet small={short} label="Back to Practice" onPress={close} />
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
              {/* A clue is longer than a question, so on a phone it is set closer and the answers keep their place. */}
              {!found && <CoachBubble coach={coach} text={again ?? prompt} spoken={es || book ? prompt : question} voice={voice} rate={rate} language={es ? 'es-US' : undefined} compact={!!again && room < 800} />}
              <View style={[styles.card, { padding: 18, gap: 14 }]}>
                {!found ? (
                  <>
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
                    {(book || es) && (
                      <Button secondary icon="volume" label={book ? 'Hear the word' : 'Hear the question'}
                        onPress={() => say(book ? book.word + '. ' + book.text : question)} />
                    )}
                    <View
                      style={{ flexDirection: topic === 'review' ? 'column' : 'row', gap: 9, flexWrap: 'wrap' }}
                    >
                      {q.options.map((o) => (
                        <Button
                          key={o}
                          label={o}
                          secondary={help === 'show' && o !== q.answer}
                          disabled={!canTry(tries, o, q.answer)}
                          accessibilityLabel={o + (tries.missed.includes(o) ? ', ' + againLines.tried.toLowerCase() : help === 'show' && o === q.answer ? ', tap this one' : '')}
                          style={topic === 'review' ? {} : { flex: 1, minWidth: 62, paddingHorizontal: 8 }}
                          onPress={() => {
                            if (locked.current) return;
                            const next = tryAnswer(tries, o, q.answer);
                            if (next === tries) return;
                            voice.reset();
                            setTries(next);
                            if (next.found) setLog([...log, { key: q.key, right: next.first === q.answer }]);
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
                      {es ? '¡Muy bien!' : cheer}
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
                    {(!q.own || ownClips.length > 0) && <Button
                      secondary
                      icon="volume"
                      label={book ? 'Read together' : 'Hear the answer'}
                      onPress={() => {
                        selectWord(-1);
                        if (q.own) void voice.playRecording(ownClips, rate);
                        else say(answerLine);
                      }}
                    />}
                  </>
                )}
                {!!voice.error && <Body>{voice.error}</Body>}
              </View>
            </>
          )}
        </View>
      </ScrollView>
      {/* The way forward stays at the foot of the screen, so no one scrolls past the answer or the review to find it. */}
      {!!q && !done && found && (
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
          <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
            <Button label={index + 1 === round.length ? 'Finish round' : 'Next card'} onPress={advance} />
          </View>
        </View>
      )}
      {!!q && done && (
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
          <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', flexDirection: 'row', gap: 10 }}>
            {blend && (
              <Button
                secondary
                label="Choose a little book"
                style={{ flex: 1, paddingHorizontal: 10 }}
                onPress={() => {
                  setRound([]);
                  browse(true);
                }}
              />
            )}
            <Button label="Play another round" style={{ flex: 1, paddingHorizontal: 10 }} onPress={() => start()} />
          </View>
        </View>
      )}
    </View>
  );
}
