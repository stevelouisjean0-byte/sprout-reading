import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, Pressable, useWindowDimensions } from 'react-native';
import { cardName, soundTip, games, lessons, nextRound, progress, gap, type Game, type Attempt } from './games';
import { HappyBuddy } from './Garden';
import { LetterPicture } from './LetterPicture';
import { Icon } from './Artwork';
import { C, F, R, Heading, Body, Button, IconButton, Label, styles, Text, wholeWords } from './ui';
import { clueLine, coachFor, gameLine, praise, steps } from './coach';
import { exerciseLine } from './book-labels';
import { recordedPrompt } from './spoken-library';
import { againLines, canTry, helpFor, noTries, tryAnswer } from './tries';
import { CoachBubble, CoachFace } from './CoachBubble';
import { LearningGoal } from './LearningGoal';
import { useRoom } from './useRoom';
import { storyCatalog } from './catalog';
import { useOpeningLine, useReadingVoice } from './useReadingVoice';
import type { Level, PracticeResult } from './types';

type Props = {
  quiet?:boolean;spanish?:boolean;
  level: Level;
  history: PracticeResult[];
  game: Game;
  speechRate: number;
  close: () => void;
  onComplete: (result: Omit<PracticeResult, 'id' | 'readerId'>) => void;
};

export function GameShelf({ history, level, open }: { history: PracticeResult[]; level: Level; open: (game: Game) => void }) {
  const { width, fontScale } = useWindowDimensions();
  // Compact rows keep the four games together, ahead of the learning path.
  if (width < 600 || width / fontScale < 440) {
    const large = width / fontScale < 300;
    return <View style={{gap: 9}}>
      {(Object.keys(games) as Game[]).map(key => {
        const g = games[key], {stars} = progress(history, key);
        return <Pressable key={key} accessibilityRole="button"
          accessibilityLabel={cardName(g, exerciseLine(key, level), stars)}
          onPress={() => open(key)}
          style={({pressed}) => ({flexDirection:'row', alignItems:'center', gap:10, backgroundColor:g.color,
            borderRadius:R.lg, paddingVertical:12, paddingHorizontal:12, minHeight:74, opacity:pressed ? .78 : 1})}>
          {!large && <View aria-hidden style={{width:48, minHeight:48, paddingVertical:6, borderRadius:16,
            alignItems:'center', justifyContent:'center', backgroundColor:C.white}}>
            <Text style={{fontFamily:F.display, fontSize:20, fontWeight:'600', color:g.ink}}>{g.mark}</Text>
          </View>}
          <View style={{flex:1, gap:2}}>
            <View style={{flexDirection:'row', alignItems:'center', flexWrap:'wrap', gap:6}}>
              <Text style={{fontFamily:F.display, fontWeight:'600', fontSize:19, lineHeight:24, color:g.ink}}>{g.title}</Text>
              {stars > 0 && <View aria-hidden style={[styles.row, {gap:3}]}>
                <Icon name="star" size={14} color={g.ink} fill={g.ink}/>
                <Text style={{fontSize:14, fontWeight:'800', color:g.ink}}>{stars}</Text>
              </View>}
            </View>
            <Text style={{fontSize:15, lineHeight:20, color:g.ink}}>{g.hint}</Text>
            <Text style={{fontSize:12, lineHeight:17, color:g.ink}}>{exerciseLine(key, level)}</Text>
          </View>
          <View style={{width:34, height:34, borderRadius:17, backgroundColor:g.ink, alignItems:'center', justifyContent:'center'}}>
            <Icon name="play" size={15} color={C.white} fill={C.white}/>
          </View>
        </Pressable>;
      })}
    </View>;
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {(Object.keys(games) as Game[]).map((key) => {
        const g = games[key],
          { stars } = progress(history, key);
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={cardName(g, exerciseLine(key, level), stars)}
            onPress={() => open(key)}
            style={({ pressed }) => ({
              flexBasis: width >= 1000 ? '22%' : '46%',
              flexGrow: 1,
              minWidth: 0,
              padding: 16,
              borderRadius: R.lg,
              gap: 6,
              backgroundColor: g.color,
              opacity: pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
          >
            <View style={[styles.between, { marginBottom: 4 }]}>
              <View aria-hidden style={{ minWidth: 58, height: 52, paddingHorizontal: 10, borderRadius: R.md, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: 25, lineHeight: 31, color: g.ink }}>{g.mark}</Text>
              </View>
              <View aria-hidden style={[styles.row, { gap: 4, paddingHorizontal: 9, height: 28, borderRadius: 14, backgroundColor: '#FFFFFFB3' }]}>
                <Icon name="star" size={14} color={g.ink} fill={stars > 0 ? g.ink : 'none'} weight={2.4} />
                <Text style={{ fontSize: 14, lineHeight: 19, fontWeight: '800', color: g.ink }}>{stars}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 26, fontWeight: '600', color: g.ink }}>{g.title}</Text>
            <Body style={{ fontSize: 15, lineHeight: 21, color: g.ink, flexGrow: 1 }}>{g.hint}</Body>
            <Text style={{ fontSize: 13, lineHeight: 18, color: g.ink }}>{exerciseLine(key, level)}</Text>
            <View style={[styles.row, { alignSelf: 'flex-start', gap: 6, height: 36, paddingLeft: 12, paddingRight: 15, marginTop: 6, borderRadius: 18, backgroundColor: g.ink }]}>
              <Icon name="play" size={13} color={C.white} fill={C.white} />
              <Text style={{ fontFamily: F.display, color: C.white, fontWeight: '600', fontSize: 15, lineHeight: 20 }}>Play</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
export function LearningGame({ quiet,spanish,game, level, history, speechRate, close, onComplete }: Props) {
  const pool = useMemo(() => lessons(game, storyCatalog, level), [game, level]);
  const [round, newRound] = useState(() => nextRound(pool, history, game));
  const [attempts, record] = useState<Attempt[]>([]);
  const [tries, setTries] = useState(noTries<string>);
  const [challenge, show] = useState(false);
  const [tapped, mark] = useState<number[]>([]);
  const count = tapped.length;
  const [done, finish] = useState(false);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const locked = useRef(false);
  const i = attempts.length;
  const voice = useReadingVoice('game-' + game + '-' + i + '-' + challenge + '-' + done);
  const say = (text: string | string[]) => void voice.speak(text, speechRate);
  const g = games[game];
  const q = round[Math.min(i, round.length - 1)];
  const { item, answer, prompt, choices, harder } = q;
  // The card opens the way forward once its answer is found. A star is for finding it first.
  const answered = tries.found;
  const correct = tries.first === answer;
  const help = helpFor(tries);
  const score = attempts.filter((x) => x.right).length;
  const counting = game === 'counting',
    alphabet = game === 'alphabet',
    sight = game === 'sight';
  const coach = coachFor[game];
  const intro = gameLine(game, item, prompt, 'learn');
  const line = help === 'clue' ? clueLine(game, item, harder) : help === 'show' ? { text: 'Try again. ' + againLines.tap(answer), spoken: [againLines.show, intro.spoken].flat() }
    : challenge ? gameLine(game, item, prompt, 'try', harder) : intro;
  const todo = steps[game][!challenge ? 'learn' : harder ? 'harder' : 'try'];
  // A child who cannot read the answers yet hears each one, and can hear any of them again.
  const says = challenge && game === 'builder' && choices.every(option => recordedPrompt(option).length > 0);
  const opening = help === 'show' ? line.spoken
    : [help === 'clue' ? line.spoken : says ? [todo, harder ? item.hint : item.word] : [line.spoken, todo], says ? [...choices] : []].flat(3);
  // Every card says its own line as it opens. The end of a round says its words once more.
  useOpeningLine(voice, [i, challenge, tries.missed.length, answered, done].join(), done ? [praise.round, ...round.map((x) => x.item.word)]
    : answered ? [againLines.found, correct ? praise.star : [], intro.spoken].flat(2) : opening, speechRate);
  const directions=alphabet?(harder?'Busca la mayúscula.':'Busca la minúscula.'):counting?'Cuenta las estrellas.':sight?'¿Qué palabra falta?':harder?'¿Qué palabra significa esto?':'Elige el significado de la palabra.';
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
  // The room the app draws in, so a phone with a notch is not taken for a taller one.
  const { width, height } = useRoom();
  /** A short phone: the card is drawn a little tighter, so it fits without scrolling. */
  const short = height < 740;
  const compact = width < 500;
  const textSize = title.length <= 3 ? 68 : title.length <= 11 ? 41 : 28;
  const back = () => {
    voice.reset();
    close();
  };
  useEffect(() => {
    locked.current = false;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [i, challenge, done, answered, tries.missed.length]);
  function advance() {
    if (locked.current || !answered || done) return;
    locked.current = true;
    const updated = [...attempts, { key: item.key, right: correct }];
    record(updated);
    show(false);
    mark([]);
    setTries(noTries<string>());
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
              borderRadius: R.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: tapped.includes(n) ? g.ink : C.white,
            }}
          >
            {tapped.includes(n) ? (
              <Text style={{ fontFamily: F.display, color: 'white', fontWeight: '600', fontSize: 24 }}>{tapped.indexOf(n) + 1}</Text>
            ) : (
              <Icon name="star" size={29} color={C.sunDark} fill={C.sun} />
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
      <View style={{ backgroundColor: C.paper, borderBottomWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingVertical: 10 }}>
        <View style={[styles.row, { width: '100%', maxWidth: 700, alignSelf: 'center', gap: 12 }]}>
          <IconButton label="Back to practice activities" name="chevron-left" onPress={back} />
          <Text style={{ flex: 1, fontFamily: F.display, color: C.ink, fontSize: 20, lineHeight: 26 }}>{g.title}</Text>
          <View style={[styles.row, { gap: 6, height: 36, paddingHorizontal: 13, borderRadius: 18, backgroundColor: C.sunTint }]}>
            <Icon name="star" color={C.sunInk} fill={C.sunInk} size={17} />
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.display, fontWeight: '600', fontSize: 18, lineHeight: 23, color: C.sunInk }}>
              {score + Number(answered && correct)}
            </Text>
          </View>
        </View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: compact ? 16 : 30, paddingTop: short ? 10 : compact || height < 800 ? 16 : 30, paddingBottom: short ? 8 : height < 800 ? 16 : 24 }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center', gap: short ? 10 : 16 }}>
          {done ? (
            <View style={{ gap: short ? 12 : 18, alignItems: 'center', paddingTop: short ? 6 : 18 }}>
              <HappyBuddy still={quiet}><CoachFace coach={coach} size={short ? 88 : 124} /></HappyBuddy>
              {!quiet&&<Text style={styles.body}>Your garden grew one step.</Text>}
              <Heading>{praise.round}</Heading>
              <View style={[styles.row, { gap: 8 }]}>
                {attempts.map((a, n) => (
                  <View key={n} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: a.right ? C.sun : C.mint }}>
                    <Icon name={a.right ? 'star' : 'leaf'} size={24} color={a.right ? C.sunInk : C.green} fill={a.right ? C.sunInk : 'none'} />
                  </View>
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
                        height: 10,
                        width: 24,
                        borderRadius: 5,
                        backgroundColor: n < i ? C.green : n === i ? C.sunDark : C.sand,
                      }}
                    />
                  ))}
                </View>
              </View>
              {answered ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={{ backgroundColor: g.color, borderRadius: R.xl, padding: 22, gap: 12 }}
                >
                  <View style={[styles.row, { gap: 10 }]}>
                    <CoachFace coach={coach} size={68} />
                    {correct && <Icon name="star" color={C.sunDark} fill={C.sun} size={34} />}
                  </View>
                  <Heading style={{ color: g.ink }}>
                    {againLines.found}{correct ? ' ' + praise.star : ''}
                  </Heading>
                  <Text style={{ fontSize: 22, lineHeight: 32, color: g.ink }}>{explain}</Text>
                  <Button secondary label="Hear the answer" icon="volume" onPress={() => say(intro.spoken)} />
                </View>
              ) : (
                <>
                  {/* The first card with its picture fills a phone, so the line waits for a taller window. */}
                  {i === 0 && !challenge && <LearningGoal id={game} language={spanish ? 'es' : 'en'} color={g.ink} min={820} />}
                  {/* One direction at a time, so every answer fits on a phone. */}
                  {/* A clue is longer than a direction, so on a phone it is set closer and the answers keep their place. */}
                  {!(says && help === 'ask') && <CoachBubble coach={coach} {...line} voice={voice} rate={speechRate} compact={height < 660 || (help !== 'ask' && height < 800)} />}
                  {help === 'ask' && <Pressable accessibilityRole="button" accessibilityLabel={'Hear what to do: ' + todo} onPress={() => say(says ? [todo, ...choices] : todo)}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14, borderRadius: R.lg, backgroundColor: C.sunTint, borderWidth: 1.5, borderColor: C.sun, opacity: pressed ? .75 : 1 })}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><Icon name="volume" size={19} color={C.sunInk} weight={2.6}/></View>
                    <View style={{ flex: 1 }}><Label style={{ color: C.sunInk }}>WHAT TO DO</Label><Text style={{ fontFamily: F.display, fontSize: 19, lineHeight: 26, color: C.sunInk }}>{todo}</Text></View>
                  </Pressable>}
                  {spanish&&<Button secondary small icon="volume" label={directions} onPress={()=>void voice.speak(directions,speechRate,'es-US')}/>}
                  <View
                    style={{
                      backgroundColor: g.color,
                      borderRadius: R.xl,
                      padding: short ? 12 : compact ? 18 : 26,
                      gap: short ? 8 : 12,
                      alignItems: 'center',
                    }}
                  >
                    {alphabet && !challenge && (
                      <LetterPicture word={item.example} size={short ? 72 : compact ? 106 : 134}/>
                    )}
                    {(!challenge || !counting) && (
                      <Text
                        accessibilityRole="header"
                        maxFontSizeMultiplier={wholeWords(title, Math.min(width, 640) - (compact ? 74 : 112), textSize)}
                        style={{
                          fontFamily: F.display,
                          fontWeight: '600',
                          fontSize: textSize,
                          lineHeight: textSize * 1.24,
                          color: g.ink,
                          textAlign: 'center',
                        }}
                      >
                        {title}
                      </Text>
                    )}
                    {alphabet&&!challenge&&<Button secondary icon="volume" label={soundTip(item.word)} onPress={()=>say(soundTip(item.word))}/>}
                    {stars}
                    {!challenge && counting && (
                      <Text style={{ fontSize: 22, textAlign: 'center', lineHeight: 32, color: g.ink }}>{item.hint}</Text>
                    )}
                    {game === 'builder' && (!challenge || !harder) && (
                      <View style={{ borderLeftWidth: 3, borderColor: g.ink, paddingLeft: 12, gap: 6 }}>
                        <Text style={{ fontSize: 18, lineHeight: 27, color: g.ink }}>{item.example}</Text>
                        <Text style={{ fontSize: 15, fontWeight: '600', color: g.ink }}>{item.source}</Text>
                      </View>
                    )}
                  </View>
                  {challenge && (
                    <View style={{ gap: short ? 8 : 10, flexDirection: alphabet || counting ? 'row' : 'column' }}>
                      {choices.map((option) => {
                        const tried = tries.missed.includes(option), off = !canTry(tries, option, answer);
                        const shown = help === 'show' && option === answer;
                        const choice = (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={option + (tried ? ', ' + againLines.tried.toLowerCase() : shown ? ', tap this one' : '')}
                          accessibilityState={{ disabled: off }}
                          disabled={off}
                          key={option}
                          onPress={() => {
                            if (!answered && !locked.current) {
                              voice.reset();
                              // Counting starts over, so the next try is a fresh count.
                              if (option !== answer) mark([]);
                              setTries(tryAnswer(tries, option, answer));
                            }
                          }}
                          style={({ pressed }) => ({
                            backgroundColor: off ? C.paper : pressed || shown ? C.mint : C.white,
                            borderWidth: 1.5,
                            borderBottomWidth: off ? 1.5 : 4,
                            borderColor: shown ? C.green : C.lineDark,
                            padding: 13,
                            paddingVertical: short ? 8 : 13,
                            borderRadius: R.md,
                            transform: [{ translateY: pressed ? 2 : 0 }],
                            flex: alphabet || counting ? 1 : undefined,
                            minHeight: short ? 56 : 62,
                            justifyContent: 'center',
                          })}
                        >
                          <Text
                            style={{
                              fontSize: alphabet || counting ? 30 : 20,
                              lineHeight: alphabet || counting ? 38 : 28,
                              fontFamily: F.display,
                              color: off ? C.muted : C.greenDark,
                              textAlign: 'center',
                              fontWeight: '600',
                            }}
                          >
                            {option}
                          </Text>
                          {tried && !alphabet && !counting && (
                            <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.muted, textAlign: 'center' }}>{againLines.tried}</Text>
                          )}
                        </Pressable>
                        );
                        return says ? <View key={option} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1 }}>{choice}</View><IconButton name="volume" label={'Hear: ' + option} onPress={() => say(option)}/></View> : choice;
                      })}
                    </View>
                  )}
                </>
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
      {/* The way forward stays at the foot of the screen, so no one scrolls to find it. */}
      {(done || !challenge || answered) && (
        <View style={{ paddingHorizontal: compact ? 16 : 30, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
          <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center', gap: 10, flexDirection: done ? 'row' : 'column' }}>
            {done && <>
              <Button secondary label="Choose another game" onPress={back} style={{ flex: 1, paddingHorizontal: 10 }} />
              <Button label="Play another round" onPress={replay} icon="play" style={{ flex: 1, paddingHorizontal: 10 }} />
            </>}
            {!done && !challenge && (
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
            {!done && answered && (
              <Button
                label={i + 1 === round.length ? 'See my stars' : 'Next card'}
                trailingIcon="chevron-right"
                onPress={advance}
              />
            )}
          </View>
        </View>
      )}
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
