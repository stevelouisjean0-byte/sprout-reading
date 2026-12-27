import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState, View, ScrollView, Pressable, Platform } from 'react-native';
import { Body, Button, C, F, Heading, IconButton, Label, Text, R } from './ui';
import { coachFor, tryAgain, why } from './coach';
import { CoachBubble, CoachFace } from './CoachBubble';
import { Icon } from './Artwork';
import { useRoom } from './useRoom';
import { LearningGoal } from './LearningGoal';
import { useOpeningLine, useReadingVoice, type ReadingVoice } from './useReadingVoice';
import { recordedPrompt, recordedSound } from './spoken-library';
import { againLines, canTry, helpFor, noTries, tryAnswer } from './tries';
import { paperLink } from './daily-reading';
import { scrollFor } from './scroll-for';
import { createWordClock } from './word-clock';
import type { PracticeResult, Reader } from './types';
import {
  setNote,
  type PaperNote,
  afterCheck,
  beginLesson,
  buildLines,
  checkTiles,
  lessons,
  pathPlan,
  score,
  shuffle,
  spelling,
  trayFor,
  type Draft,
} from './word-path';

type Inputs = { reader: Reader; history: PracticeResult[] };
type Result = Omit<PracticeResult, 'id' | 'readerId'>;
const row = { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 } as const;
const panel = { borderRadius: R.lg, padding: 18, gap: 14, backgroundColor: C.white } as const;
const title = { fontSize: 24, lineHeight: 31 } as const;

function Boxes({
  word,
  filled,
  editing,
  mark,
  large = false,
  letters = false,
  tap,
}: {
  word: string;
  filled?: string[];
  editing?: number | null;
  mark?: string;
  large?: boolean;
  /** Empty boxes show the letter that goes there, so the child can match it. */
  letters?: boolean;
  tap?: (index: number) => void;
}) {
  const parts = word.split('.');
  const [beat, setBeat] = useState(-1);
  const focus = mark ? word.indexOf(mark) : -1;
  return (
    <View
      style={{ ...row, gap: 6, justifyContent: 'center' }}
      accessible={!tap}
      accessibilityLabel={
        tap
          ? undefined
          : parts.map((v, i) => 'Box ' + (i + 1) + ' ' + (filled ? (filled[i] ?? 'empty') : v)).join(', ')
      }
    >
      {parts.map((v, i) => {
        const index = parts.slice(0, i).join('.').length + (i ? 1 : 0),
          highlight = focus >= 0 && index >= focus && index < focus + mark!.length;
        const empty = !!filled && !filled[i];
        const next = empty && filled!.length === i && editing === null;
        const tile = (
          <View
            style={{
              width: tap ? '100%' : large ? '21%' : '20%',
              minWidth: 44,
              maxWidth: large ? 76 : 58,
              alignItems: 'center',
              paddingVertical: large ? 14 : 8,
              borderRadius: 14,
              backgroundColor: highlight ? C.sun : C.white,
              borderWidth: 1.5,
              borderBottomWidth: 4,
              borderColor: (filled ? editing : beat) === i ? C.coral : highlight || next ? C.sunDark : C.mintDeep,
            }}
          >
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{
                fontFamily: F.display,
                fontSize: large ? 29 : 23,
                lineHeight: large ? 36 : 31,
                color: highlight ? C.sunInk : empty ? C.muted : C.forest,
                opacity: empty && letters ? 0.6 : 1,
              }}
            >
              {empty ? (letters ? v : '·') : filled ? filled[i] : v}
            </Text>
          </View>
        );
        return tap ? (
          <Pressable
            key={i}
            accessibilityLabel={
              filled
                ? 'Edit box ' + (i + 1) + ', ' + (filled[i] ?? (letters ? v + ' goes here' : 'empty'))
                : 'Tap sound box ' + (i + 1) + ', ' + v
            }
            accessibilityRole="button"
            accessibilityState={{ selected: (filled ? editing : beat) === i }}
            onPress={() => {
              if (!filled) setBeat(i);
              tap(i);
            }}
            style={{ width: '21%', minWidth: 44, maxWidth: 76 }}
          >
            {tile}
          </Pressable>
        ) : (
          <React.Fragment key={i}>{tile}</React.Fragment>
        );
      })}
    </View>
  );
}
/** Plays one line. While it plays, the same button stops it, so nothing below it moves. */
function Hear({ voice, line, rate, ...button }: { voice: ReadingVoice; line: string | string[]; rate: number } & Omit<React.ComponentProps<typeof Button>, 'onPress' | 'icon'>) {
  const text = JSON.stringify(line);
  const clips = useMemo(() => recordedPrompt(JSON.parse(text)), [text]);
  const playing = voice.speaking && clips.length > 0 && voice.now === clips[0];
  return <Button {...button} icon={playing ? 'pause' : 'volume'} accessibilityLabel={playing ? 'Stop audio' : button.accessibilityLabel ?? button.label}
    onPress={() => void (playing ? voice.stop() : voice.speak(line, rate))} />;
}

/** The same speaker as a round button, for a row with no room for its label. */
function HearIcon({ voice, line, rate, label }: { voice: ReadingVoice; line: string | string[]; rate: number; label: string }) {
  const text = JSON.stringify(line);
  const clips = useMemo(() => recordedPrompt(JSON.parse(text)), [text]);
  const playing = voice.speaking && clips.length > 0 && voice.now === clips[0];
  return <IconButton name={playing ? 'pause' : 'volume'} label={playing ? 'Stop audio' : label} onPress={() => void (playing ? voice.stop() : voice.speak(line, rate))} style={roundSpeaker} />;
}
const roundSpeaker = { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, borderWidth: 0 } as const;

/** A line of text that is its own speaker button, for a page with no room for a separate one. */
function HearLine({ voice, line, rate, label }: { voice: ReadingVoice; line: string; rate: number; label: string }) {
  const clips = useMemo(() => recordedPrompt(line), [line]);
  const playing = voice.speaking && clips.length > 0 && voice.now === clips[0];
  return <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Stop audio' : label + ': ' + line} onPress={() => void (playing ? voice.stop() : voice.speak(line, rate))}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? .7 : 1 })}>
    <View aria-hidden style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}><Icon name={playing ? 'pause' : 'volume'} size={18} color={C.greenDark} weight={2.4}/></View>
    <Body style={{ flex: 1, color: C.forest }}>{line}</Body>
  </Pressable>;
}

/** Every tile of the word, plus a few more, in one row where they fit and two even rows where they do not. */
function Tray({ bank, width, disabled, add }: { bank: string[]; width: number; disabled: boolean; add: (tile: string) => void }) {
  const gap = 6, room = Math.min(width, 640) - 28;
  const across = room >= bank.length * 46 + (bank.length - 1) * gap ? bank.length : Math.ceil(bank.length / 2);
  const tileWidth = Math.min(88, Math.floor((room - (across - 1) * gap) / across));
  return (
    <View testID="tile-tray" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap }}>
      {bank.map((tile, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityLabel={'Add ' + tile}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => add(tile)}
          style={({ pressed }) => ({
            width: tileWidth,
            minHeight: 54,
            borderRadius: 14,
            backgroundColor: pressed ? C.sun : C.sunTint,
            justifyContent: 'center',
            alignItems: 'center',
            borderBottomColor: C.sunDark,
            borderBottomWidth: 3,
            opacity: disabled ? 0.55 : 1,
          })}
        >
          <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: F.display, color: C.sunInk, fontSize: 24 }}>{tile}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function PathCard({ reader, history, open }: { open: () => void } & Inputs) {
  const { next, waiting } = pathPlan(history, reader.level);
  const lesson = lessons.find((l) => l.id === reader.path?.unit) ?? next.lesson;
  const resume = !!reader.path;
  // The spoken name is the printed words in their order, so the two never drift apart.
  const top = resume ? 'Pick up where you left off' : waiting ? 'Extra practice' : next.ready ? 'Ready to revisit' : 'Today’s word lesson';
  const action = resume ? 'Continue lesson' : waiting ? 'Choose a lesson' : 'Start lesson';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${top}. ${lesson.title}. Build a word. Read a story. ${action}`}
      onPress={open}
      style={({ pressed }) => ({ ...panel, backgroundColor: C.forest, opacity: pressed ? 0.86 : 1, gap: 12 })}
    >
      <Label style={{ color: C.mintDeep }}>
        {top.toUpperCase()}
      </Label>
      <View style={{ ...row, justifyContent: 'space-between', gap: 14 }}>
        <View style={{ flex: 1, minWidth: 148, gap: 5 }}>
          <Heading style={{ ...title, color: C.white }}>{lesson.title}</Heading>
          <Text style={{ color: C.mint, fontSize: 16, lineHeight: 22 }}>Build a word. Read a story.</Text>
        </View>
        <View aria-hidden style={{ ...row, gap: 4 }}>
          {lesson.model.split('.').map((v, i) => (
            <View
              key={i}
              style={{
                backgroundColor: lesson.focus.split('.').includes(v) ? C.sun : C.white,
                borderRadius: 9,
                minWidth: 32,
                padding: 6,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: F.display, color: C.forest, fontSize: 20 }}>{v}</Text>
            </View>
          ))}
        </View>
      </View>
      <Text style={{ fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.sun }}>
        {action} <Text aria-hidden style={{ fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.sun }}>→</Text>
      </Text>
    </Pressable>
  );
}

const instructions = {
  model: 'Listen to the word. Tap once for each sound, then say it smoothly.',
  build: 'Copy the word. Tap a tile for each sound, from left to right.',
  spell: 'Listen and build a different word. One tile goes in each box.',
  read: 'Read the story. Find a clue before you choose.',
};
const esp = {
  model: 'Escucha la palabra. Da un toque por cada sonido y luego dilo todo seguido.',
  build: 'Copia la palabra. Toca una ficha por cada sonido de izquierda a derecha.',
  spell: 'Escucha y forma otra palabra. Pon una ficha en cada casilla.',
  read: 'Lee la historia. Busca una pista antes de elegir.',
};

function useWordClock(onTick?: () => void) {
  const clock = useMemo(() => onTick && createWordClock(onTick), [onTick]);
  useLayoutEffect(() => {
    if (!clock) return;
    const web = Platform.OS === 'web' && typeof document !== 'undefined';
    const visibility = () => clock({ hidden: web && document.hidden });
    const hide = () => clock({ hidden: true });
    const app = AppState.addEventListener('change', state => clock({ active: state === 'active' }));
    const blur = Platform.OS === 'android' && AppState.addEventListener('blur', () => clock({ focused: false }));
    const focus = Platform.OS === 'android' && AppState.addEventListener('focus', () => clock({ focused: true }));
    if (web) {
      document.addEventListener('visibilitychange', visibility);
      globalThis.addEventListener('pagehide', hide);
      globalThis.addEventListener('pageshow', visibility);
    }
    clock({ active: AppState.currentState === 'active', hidden: web && document.hidden });
    return () => {
      clock({ active: false });
      app.remove();
      if (blur) blur.remove();
      if (focus) focus.remove();
      if (web) {
        document.removeEventListener('visibilitychange', visibility);
        globalThis.removeEventListener('pagehide', hide);
        globalThis.removeEventListener('pageshow', visibility);
      }
    };
  }, [clock]);
  return clock;
}

export function WordPath({
  reader,
  history,
  rate,
  change,
  close,
  saveError,
  daily,
}: Inputs & {
  rate: number;
  change: (d?: Draft, result?: Result) => void;
  close: () => void;
  saveError: boolean;
  daily?: {
    onTick: () => void;
    timeUp: () => boolean;
    onPaper: () => void;
    onStory: () => void;
    storyTitle: string;
    paused: boolean;
  };
}) {
  const plan = pathPlan(history, reader.level);
  const [finished, finish] = useState<{ draft: Draft; choice: number } | null>(null);
  const [browse, setBrowse] = useState(!daily && !reader.path && plan.waiting);
  const [replacement, replace] = useState<Draft>();
  const [beat, setBeat] = useState(-1);
  const [misses, setMisses] = useState(0);
  const [note, setNoteFor] = useState<keyof typeof buildLines>();
  const [edit, setEdit] = useState<number | null>(null);
  const [built, build] = useState(false);
  // A lesson that is opened again after help still shows its letters.
  const [letters, showLetters] = useState(!!reader.path?.help);
  const [es, spanish] = useState(!!reader.spanish);
  const [tries, setTries] = useState(noTries<number>);
  const answered = useRef(false);
  const d = finished?.draft ?? reader.path ?? beginLesson(plan.next.lesson.id, plan.next.form);
  const l = lessons.find((x) => x.id === d.unit)!;
  const scene = l.forms[d.form],
    step = d.step;
  const key = l.id + '-' + d.form + '-' + step + '-' + !!finished + '-' + browse;
  const voice = useReadingVoice(key);
  const { width, height, fontScale, snug } = useRoom();
  // The tiles and the main button stay on screen under the page. With very large text or a short screen they scroll with it.
  const pinned = height >= 560 && fontScale <= 1.3;
  const phone = width < 600;
  // An iPhone SE or mini is narrower as well as shorter, so it is drawn tightest.
  const tight = snug && height < 740;
  // The boxes and the line under them stay in sight while a word is built, also on a small phone.
  const page = useRef<React.ElementRef<typeof ScrollView>>(null);
  const spot = useRef({ panel: 0, boxes: 0, tall: 0, offset: 0, room: 0 });
  const showBoxes = () => {
    const { panel, boxes, tall, offset, room } = spot.current;
    const y = pinned ? scrollFor(panel + boxes, panel + boxes + tall, offset, room) : undefined;
    if (y !== undefined) page.current?.scrollTo({ y, animated: true });
  };
  useLayoutEffect(() => { spot.current.offset = 0; }, [key, replacement]);
  const clock = useWordClock(daily?.onTick);
  // A letter sound is part of the work, so the practice clock keeps running through it.
  const speaking = voice.speaking && (!voice.now || voice.now.end - voice.now.start > 1);
  useLayoutEffect(() => {
    clock?.({
      paused: daily?.paused ?? true, speaking, browsing: browse,
      switching: !!replacement, finished: !!finished,
    });
  }, [clock, daily?.paused, speaking, browse, replacement, finished]);
  const say = (text: string | string[], speed = rate) => void voice.speak(text, speed);
  /** A box or a tile says its sound, and can lead into the whole word. */
  const sound = (tile: string, then?: string) => {
    const clip = recordedSound(tile);
    if (clip) void voice.playRecording([clip, ...(then ? recordedPrompt(then) : [])], rate, { auto: true });
  };
  const target = step === 'model' ? l.model : step === 'build' ? l.guide : scene.target;
  const word = spelling(target);
  const bank = useMemo(() => trayFor(target), [target]);
  const order = useMemo(() => shuffle([0, 1, 2]), [scene]);
  function restart() {
    voice.reset();
    setBeat(-1);
    setEdit(null);
    setNoteFor(undefined);
    setMisses(0);
    showLetters(false);
    build(false);
    setTries(noTries<number>());
  }
  function advance(newDraft: Draft) {
    restart();
    finish(null);
    setBrowse(false);
    replace(undefined);
    answered.current = false;
    // Save the next step first so a short routine can resume here later.
    change(newDraft);
    if (daily?.timeUp()) {
      clock?.({ switching: true });
      daily.onPaper();
    }
  }
  function choose(draft: Draft) {
    if (!finished && reader.path && reader.path.unit !== draft.unit) replace(draft);
    else advance(reader.path?.unit === draft.unit ? reader.path : draft);
  }
  function check() {
    if (built || d.tiles.length !== target.split('.').length) return;
    setEdit(null);
    const result = checkTiles(target, d.tiles), missed = misses + Number(!result.ok);
    const line = afterCheck(result, missed);
    setMisses(missed);
    setNoteFor(line);
    if (result.ok) build(true);
    else {
      // The tiles that fit stay. The others go back, so no box is left holding the wrong letter.
      change({ ...d, help: true, tiles: d.tiles.slice(0, result.keep) });
      if (line === 'again') showLetters(true);
    }
    say([buildLines[line], word]);
    showBoxes();
  }
  function place(tile: string) {
    const tiles = [...d.tiles];
    tiles[edit ?? tiles.length] = tile;
    setEdit(null);
    setNoteFor(undefined);
    change({ ...d, tiles });
    sound(tile);
    showBoxes();
  }
  function takeBack(tiles: string[]) {
    setEdit(null);
    setNoteFor(undefined);
    change({ ...d, tiles });
  }
  /** The first choice is the one that is saved. The lesson ends once the clue is found. */
  function complete(tapped: number) {
    const next = tryAnswer(tries, tapped, 0);
    if (answered.current || next === tries) return;
    if (!next.found) { setTries(next); return; }
    const choice = next.first ?? 0;
    answered.current = true;
    clock?.({ finished: true });
    restart();
    finish({ draft: d, choice });
    change(undefined, score(d, choice));
  }
  function back() {
    if (replacement) {
      replace(undefined);
      return;
    }
    if (browse) {
      setBrowse(false);
      return;
    }
    void voice.stop();
    clock?.({ active: false });
    close();
  }
  const index = ['model', 'build', 'spell', 'read'].indexOf(step);
  const directions = es ? esp[step] : instructions[step];
  const help = helpFor(tries);
  const readClue = help === 'clue' ? tryAgain + ' ' + why.story + ' Listen once more.' : 'Try again. ' + againLines.tap(scene.choices[0]);
  useOpeningLine(voice, key + tries.missed.length, tries.missed.length ? [...(help === 'show' ? [againLines.show] : [tryAgain, why.story]), scene.passage] : step === 'read' || es ? instructions[step] : [instructions[step], word], rate, !finished && !browse && !(daily?.paused ?? false));
  useOpeningLine(voice, 'found ' + key, againLines.found, rate, !!finished && !browse);
  const spelled = step === 'build' || step === 'spell';
  const language = <Button quiet small label={es ? (snug ? 'English' : 'English directions') : 'Español'} accessibilityLabel={es ? 'English directions' : 'Español'} onPress={() => spanish(!es)} style={snug ? { paddingHorizontal: 6 } : undefined} />;
  const full = d.tiles.length === target.split('.').length;
  /** What the child needs next. It stays in reach at the bottom of the screen. */
  const controls = browse ? null
    : finished ? (daily ? null : <Button sunny label="Finish lesson" onPress={close} />)
    : step === 'read' ? null
    : step === 'model' ? <Button label="Build with me" onPress={() => advance({ ...d, step: 'build' })} />
    : built ? (
      <Button
        sunny
        label={step === 'build' ? 'Try on my own' : 'Read a tiny story'}
        onPress={() =>
          advance(
            step === 'build'
              ? { ...d, step: 'spell', tiles: [], help: false }
              : { ...d, step: 'read', tiles: [], help: false, first: !d.help },
          )
        }
      />
    ) : (
      <View style={{ gap: 9 }}>
        <Tray bank={bank} width={pinned ? width : width - 36} disabled={edit === null && full} add={place} />
        <View style={{ flexDirection: 'row', gap: 9 }}>
          <Button secondary label="Undo" disabled={!d.tiles.length} onPress={() => takeBack(d.tiles.slice(0, -1))} style={{ paddingHorizontal: 14 }} />
          <Button secondary label="Clear" disabled={!d.tiles.length} onPress={() => takeBack([])} style={{ paddingHorizontal: 14 }} />
          <Button label="Check my word" disabled={!full} onPress={check} style={{ flex: 1, paddingHorizontal: 10 }} />
        </View>
      </View>
    );
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <View
        style={{
          ...row,
          alignSelf: 'center',
          width: '100%',
          maxWidth: 700,
          paddingHorizontal: 16,
          paddingVertical: 10,
        }}
      >
        <IconButton name="chevron-left" label={browse ? 'Back to lesson' : 'Close word lesson'} onPress={back} />
        <View style={{ flex: 1, gap: 3 }}>
          <Label>{daily ? 'Word lesson · 1 of 3' : browse ? 'WORD LESSONS' : finished ? 'READ TOGETHER' : 'STEP ' + (index + 1) + ' OF 4'}</Label>
          <Text style={{ fontSize: 19, color: C.ink, fontFamily: F.display }}>
            {browse ? 'Choose a sound' : l.title}
          </Text>
        </View>
        {!daily && !browse && (
          <Button
            small
            secondary
            label="All lessons"
            onPress={() => {
              void voice.stop();
              setBrowse(true);
            }}
          />
        )}
      </View>
      <ScrollView
        key={key + !!replacement}
        ref={page}
        scrollEventThrottle={64}
        onLayout={(event) => { spot.current.room = event.nativeEvent.layout.height; }}
        onScroll={(event) => { spot.current.offset = event.nativeEvent.contentOffset.y; }}
        contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: browse ? 45 : tight ? 8 : snug ? 14 : 45, paddingTop: 6 }}
      >
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: browse ? 16 : tight ? 8 : snug ? 12 : 16 }}>
          {saveError && <Body>Progress is temporary. Ask a grown-up to check storage.</Body>}
          {browse ? (
            replacement ? (
              <View style={panel}>
                <Heading style={title}>Switch lessons?</Heading>
                <Body>This will replace your unfinished word lesson. Your finished work stays safe.</Body>
                <Button label="Switch lesson" onPress={() => advance(replacement)} />
                <Button
                  secondary
                  label="Keep my place"
                  onPress={() => {
                    replace(undefined);
                    setBrowse(false);
                  }}
                />
              </View>
            ) : (
              <>
                <Body>Choose any sound. You can come back to the others.</Body>
                {plan.items.map(({ lesson, index, ready, form, last, repeated }) => (
                  <Pressable
                    key={lesson.id}
                    accessibilityRole="button"
                    accessibilityLabel={lesson.title}
                    onPress={() => choose(beginLesson(lesson.id, form))}
                    style={({ pressed }) => ({
                      ...panel,
                      ...row,
                      padding: 15,
                      backgroundColor: pressed ? C.mint : C.white,
                    })}
                  >
                    <View
                      style={{
                        width: 54,
                        borderRadius: 14,
                        backgroundColor: C.sunTint,
                        paddingVertical: 12,
                        alignItems: 'center',
                      }}
                    >
                      <Heading style={{ ...title, color: C.sunInk }}>{spelling(lesson.focus)}</Heading>
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 19, color: C.ink }}>
                        {index + 1}. {lesson.title}
                      </Text>
                      <Text style={{ fontSize: 16, color: C.greenDark }}>
                        {spelling(lesson.model)} ·{' '}
                        {reader.path?.unit === lesson.id
                          ? 'Resume'
                          : ready
                            ? 'Revisit'
                            : repeated
                              ? 'Checked twice'
                              : last
                                ? 'Practiced'
                                : 'Try it'}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </>
            )
          ) : finished && daily ? (
            <View style={{ ...panel, backgroundColor: C.mint }}>
              <Label>{againLines.found.toUpperCase()}</Label>
              <Heading style={title}>{scene.choices[0]}</Heading>
              <Body>{scene.why}</Body>
              {daily.timeUp() ? (
                <Button sunny label="Go to paper" onPress={daily.onPaper} />
              ) : (
                <Button sunny label={'Read ' + daily.storyTitle} onPress={daily.onStory} />
              )}
            </View>
          ) : finished ? (
            <View style={[panel, snug && { padding: 14, gap: 10 }]}>
              <Label>{againLines.found.toUpperCase()}</Label>
              <Heading style={title}>{scene.choices[0]}</Heading>
              <Body>{scene.why}</Body>
              <View style={{ ...panel, backgroundColor: C.mint }}>
                <Label>READ IT SMOOTHLY</Label>
                <Text style={{ fontSize: 22, lineHeight: 33, color: C.ink }}>{scene.passage}</Text>
                <Hear small secondary voice={voice} line={scene.passage} rate={rate} label="Hear the story again" />
              </View>
              <Body>Tell someone what happened in your own words. Which part helped you figure it out?</Body>
              {!pinned && <Button sunny label="Finish lesson" onPress={close} />}
              <Button
                quiet
                small={snug}
                label="Try a different word"
                onPress={() => advance(beginLesson(l.id, d.form === 0 ? 1 : 0))}
              />
            </View>
          ) : (
            <>
              {/* On a phone the language switch sits beside the steps, so it takes no row of its own. */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ ...row, flexWrap: 'nowrap', gap: 5, flex: 1 }}>
                {['Listen', 'Build', 'Try', 'Read'].map((v, i) => (
                  <View key={v} style={{ flex: 1, gap: 6 }}>
                    <View
                      style={{
                        borderRadius: 6,
                        height: 6,
                        backgroundColor: i < index ? C.green : i === index ? C.sunDark : C.lineDark,
                      }}
                    />
                    <Text
                      style={{
                        fontFamily: F.ui,
                        fontSize: 14,
                        fontWeight: i === index ? '800' : '500',
                        color: i === index ? C.forest : C.muted,
                      }}
                    >
                      {v}
                    </Text>
                  </View>
                ))}
              </View>
              {snug && language}
              </View>
              <View style={[panel, snug && { padding: tight ? 12 : 14, gap: tight ? 8 : 10 }]} onLayout={(event) => { spot.current.panel = event.nativeEvent.layout.y + 6; }}>
                {/* This step already fills a phone, so the line waits for a taller window. */}
                {step === 'model' && <LearningGoal id="path" language={es ? 'es' : 'en'} min={900} />}
                {/* On a short phone the coach's line says it, and the boxes need the room. */}
                {!tight && <Heading style={title}>
                  {step === 'model'
                    ? 'One box, one sound'
                    : step === 'build'
                      ? 'Build “' + word + '”'
                      : step === 'spell'
                        ? 'Now try a new word'
                        : 'Find the clue'}
                </Heading>}
                {snug && step === 'read' && (help === 'clue' || help === 'show') ? (
                  <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.md, backgroundColor: C.sunTint }}>
                    <CoachFace coach={coachFor.path} size={44} />
                    <Text style={{ flex: 1, fontSize: 17, lineHeight: 24, fontWeight: '700', color: C.greenDark }}>{readClue}</Text>
                  </View>
                ) : <CoachBubble coach={coachFor.path} text={directions} voice={voice} rate={rate} language={es ? 'es-US' : 'en-US'} compact={snug} stopsAll />}
                {step === 'model' ? (
                  <>
                    <View style={{ ...panel, backgroundColor: C.forest, padding: 12, gap: tight ? 8 : phone ? 10 : 14 }}>
                      <Boxes
                        word={target}
                        mark={l.focus}
                        large
                        tap={(i) => {
                          const parts = target.split('.');
                          setBeat(i);
                          // The last sound leads into the whole word.
                          sound(parts[i], i === parts.length - 1 ? word : undefined);
                        }}
                      />
                      <Text
                        accessibilityLiveRegion="polite"
                        style={{ color: C.mint, textAlign: 'center', fontSize: 16, lineHeight: 23 }}
                      >
                        {beat < 0
                          ? 'Tap each box to hear its sound.'
                          : beat +
                            1 +
                            ' of ' +
                            target.split('.').length +
                            '   ·   ' +
                            (target.split('.')[beat].length === 2
                              ? 'Two letters, one sound'
                              : 'One letter, one sound')}
                      </Text>
                      {snug ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Text style={{ fontFamily: F.display, textAlign: 'center', color: C.white, fontSize: 34, lineHeight: 42, flex: 1 }}>{word}</Text>
                        <Hear sunny small voice={voice} line={word} rate={rate} label="Hear the word" style={{ flex: 1.4 }} />
                      </View> : <>
                        <Text style={{ fontFamily: F.display, textAlign: 'center', color: C.white, fontSize: 38 }}>
                          {word}
                        </Text>
                        <Hear sunny voice={voice} line={word} rate={rate} label="Hear the word" />
                      </>}
                    </View>
                    {snug ? <HearLine voice={voice} line={l.tip} rate={rate} label="Hear the tip" /> : <>
                      <Body style={{ color: C.forest }}>{l.tip}</Body>
                      <Hear small secondary voice={voice} line={l.tip} rate={rate} label="Hear the tip" />
                    </>}
                  </>
                ) : step === 'read' ? (
                  <>
                    {snug ? (
                      <View style={{ ...panel, backgroundColor: C.mint, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                        <Text
                          style={{
                            flex: 1,
                            fontSize: Math.max(reader.comfort?.textSize ?? 23, 22),
                            lineHeight: Math.ceil(Math.max(reader.comfort?.textSize ?? 23, 22) * 1.5),
                            color: C.ink,
                          }}
                        >
                          {scene.passage}
                        </Text>
                        <IconButton
                          name="volume"
                          label="Read it with me"
                          style={roundSpeaker}
                          onPress={() => {
                            change({ ...d, help: true });
                            say(scene.passage);
                          }}
                        />
                      </View>
                    ) : (
                      <View style={{ ...panel, backgroundColor: C.mint }}>
                        <Text
                          style={{
                            fontSize: Math.max(reader.comfort?.textSize ?? 23, 22),
                            lineHeight: Math.ceil(Math.max(reader.comfort?.textSize ?? 23, 22) * 1.5),
                            color: C.ink,
                          }}
                        >
                          {scene.passage}
                        </Text>
                        <Button
                          small
                          secondary
                          icon="volume"
                          label="Read it with me"
                          onPress={() => {
                            change({ ...d, help: true });
                            say(scene.passage);
                          }}
                        />
                      </View>
                    )}
                    {snug ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <Heading style={{ fontSize: 20, lineHeight: 27, flex: 1 }}>{scene.question}</Heading>
                        <View style={{ borderRadius: 22, backgroundColor: C.mint }}><HearIcon voice={voice} line={[scene.question, ...order.map((i) => scene.choices[i])]} rate={rate} label="Hear the question" /></View>
                      </View>
                    ) : (
                      <>
                        <Heading style={{ fontSize: 20, lineHeight: 28 }}>{scene.question}</Heading>
                        <Hear small quiet voice={voice} line={[scene.question, ...order.map((i) => scene.choices[i])]} rate={rate} label="Hear the question" />
                      </>
                    )}
                    {!snug && (help === 'clue' || help === 'show') && (
                      <Text accessibilityLiveRegion="polite" style={{ fontSize: 18, lineHeight: 26, fontWeight: '700', color: C.greenDark }}>
                        {readClue}
                      </Text>
                    )}
                    {order.map((i) => {
                      const tried = tries.missed.includes(i), off = !canTry(tries, i, 0);
                      return (
                        <Button
                          key={i}
                          secondary={help !== 'show' || i !== 0}
                          disabled={off}
                          label={scene.choices[i]}
                          accessibilityLabel={scene.choices[i] + (tried ? ', ' + againLines.tried.toLowerCase() : '')}
                          onPress={() => complete(i)}
                        />
                      );
                    })}
                  </>
                ) : (
                  <>
                    {step === 'spell' && (
                      <Text style={{ color: C.greenDark, fontSize: 18, lineHeight: 26, fontWeight: '600' }}>
                        {scene.clue}
                      </Text>
                    )}
                    <View style={{ ...row, gap: 8 }}>
                      <Hear voice={voice} line={word} rate={rate} label="Hear word" small style={{ flexGrow: 1, paddingHorizontal: 12 }} />
                      <Button
                        label="Slower"
                        small
                        secondary
                        style={{ flexGrow: 1, paddingHorizontal: 12 }}
                        onPress={() => say(word, Math.max(0.4, rate * 0.7))}
                      />
                      {!built && !letters && (
                        <Button
                          small
                          secondary
                          label="Show me"
                          style={{ flexGrow: 1, paddingHorizontal: 12 }}
                          onPress={() => {
                            change({ ...d, help: true });
                            setNoteFor('together');
                            showLetters(true);
                            say([buildLines.together, word]);
                          }}
                        />
                      )}
                    </View>
                    <View
                      onLayout={(event) => { spot.current.boxes = event.nativeEvent.layout.y; spot.current.tall = event.nativeEvent.layout.height - 8; }}
                      style={{ ...panel, backgroundColor: C.mint, paddingHorizontal: 6, paddingVertical: 14, gap: 10 }}
                    >
                      <Boxes
                        editing={edit}
                        word={target}
                        filled={d.tiles}
                        large
                        letters={letters && !built}
                        tap={
                          built
                            ? undefined
                            : (i) => {
                                setEdit(i < d.tiles.length && edit !== i ? i : null);
                                if (d.tiles[i]) sound(d.tiles[i]);
                              }
                        }
                      />
                      <Text
                        accessibilityLiveRegion="polite"
                        style={{
                          textAlign: 'center',
                          fontSize: 17,
                          lineHeight: 24,
                          minHeight: 24,
                          color: C.forest,
                          fontWeight: '700',
                        }}
                      >
                        {edit !== null
                          ? 'Pick a tile to replace box ' + (edit + 1) + '.'
                          : note
                            ? buildLines[note]
                            : letters
                              ? buildLines.together
                              : full
                                ? 'Now check your word.'
                                : 'Tap a tile below for box ' + (d.tiles.length + 1) + '.'}
                      </Text>
                    </View>
                  </>
                )}
                {!pinned && controls}
                {voice.error !== '' && (
                  <Body>
                    {voice.error} {step === 'spell' ? 'Use Show me to practice without sound.' : ''}
                  </Body>
                )}
              </View>
              {!snug && language}
            </>
          )}
        </View>
      </ScrollView>
      {pinned && controls && (
        <View style={{ backgroundColor: C.paper, borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 10 }}>
          <View style={{ width: '100%', maxWidth: 612, alignSelf: 'center' }}>{controls}</View>
        </View>
      )}
    </View>
  );
}

export function FamilyPath({ reader, history, save }: Inputs & { save: (notes: PaperNote[]) => void }) {
  const [page, setPage] = useState<number>();
  const { items, next, waiting } = pathPlan(history, reader.level);
  const [expand, setExpand] = useState(false);
  const active = items
    .filter((i) => i.last)
    .sort((a, b) => Date.parse(b.last!.completedAt) - Date.parse(a.last!.completedAt));
  const latest = active[0];
  const selected =
    (page !== undefined ? items[page] : undefined) ??
    items.find((i) => i.lesson.id === reader.path?.unit) ??
    latest ??
    next;
  const l = selected.lesson;
  const printable = paperLink(l.id);
  const note = reader.paper?.find((n) => n.unit === l.id);
  const noteFor = (value?: boolean) => save(setNote(reader.paper, l.id, value));
  const count = active.filter((i) => i.repeated).length;
  return (
    <View style={{ gap: 14 }}>
      <Heading style={title}>Reading beyond the screen</Heading>
      <LearningGoal id="paper" />
      <Body>
        {active.length
          ? active.length +
            ' of ' +
            items.length +
            ' sound patterns tried. ' +
            count +
            ' checked without in-app help on two different days with both word sets.'
          : 'Try a short word lesson together. Then use paper to see how the sound carries over.'}
      </Body>
      <View style={{ ...panel, backgroundColor: C.mint }}>
        <View style={{ ...row, justifyContent: 'space-between' }}>
          <IconButton
            label="Previous worksheet"
            name="chevron-left"
            onPress={() => setPage((selected.index + items.length - 1) % items.length)}
          />
          <Label>
            PAGE {selected.index + 1} OF {items.length}
          </Label>
          <IconButton
            label="Next worksheet"
            name="chevron-right"
            onPress={() => setPage((selected.index + 1) % items.length)}
          />
        </View>
        <Heading style={title}>{l.title}</Heading>
        <Body>
          Cover the screen. Say “{spelling(l.extra)}” without spelling it. Ask your reader to tap each sound and
          write it in a box.
        </Body>
        <Boxes word={l.extra} mark={l.focus} />
        <Body>{l.tip} If it’s hard, model the word together and try again another day.</Body>
        <Text style={{ color: C.forest, fontFamily: F.display, fontSize: 18 }}>How did it go on paper?</Text>
        <Body>Keep one note per sound on this device. It won’t affect scores.</Body>
        {note ? (
          <View style={{ gap: 6 }}>
            <Text accessibilityLiveRegion="polite" style={{ color: C.ink, fontSize: 17, fontWeight: '700' }}>
              {note.independent ? 'Wrote it independently' : 'Needed help'} · {note.date}
            </Text>
            <Body>
              {note.independent
                ? 'Have your reader make up a sentence using this word.'
                : 'Try the same pattern another day. Cover the letters and give one sound at a time.'}
            </Body>
            <Button small secondary label="Clear this note" onPress={() => noteFor()} />
          </View>
        ) : (
          <View style={row}>
            <Button small label="Wrote it independently" onPress={() => noteFor(true)} />
            <Button small secondary label="Needed help" onPress={() => noteFor(false)} />
          </View>
        )}
        {Platform.OS === 'web' && printable && (
          <Button
            secondary
            label="Open printable lessons"
            icon="download"
            onPress={() =>
              window.open(
                printable,
                '_blank',
                'noopener,noreferrer',
              )
            }
          />
        )}
      </View>
      {active.length > 0 && (
        <>
          <Heading style={{ fontSize: 20, lineHeight: 27 }}>What to work on next</Heading>
          <Body>
            Each day’s first check counts for review. Later tries still count as practice. Hearing a spelling
            prompt is fine. Revealing the word or listening to the passage counts as support.
          </Body>
          {active.slice(0, expand ? active.length : 2).map(({ lesson, last, due, ready, repeated, days }) => {
            const [spell, meaning] = last!.attempts!;
            const part = lesson.forms[Number(spell.key.split('.')[1])];
            return (
              <View key={lesson.id} style={{ ...panel, backgroundColor: C.paper, gap: 8 }}>
                <Label>
                  {lesson.title} · {days} {days === 1 ? 'day' : 'days'}
                </Label>
                <Body>
                  Spelling “{spelling(part.target)}” · {spell.right ? 'First try' : 'Used spelling help'}
                  {String.fromCharCode(10)}Story meaning ·{' '}
                  {meaning.right
                    ? 'First try'
                    : meaning.key.endsWith('.heard')
                      ? 'Read together'
                      : 'Revisit the clue'}
                </Body>
                {!spell.right && <Body>Say “{spelling(part.target)}” slowly. Map the sounds together.</Body>}
                {!spell.right && <Boxes word={part.target} mark={lesson.focus} />}
                {!meaning.right && (
                  <>
                    <Text style={{ color: C.ink, fontSize: 17, lineHeight: 24 }}>{part.passage}</Text>
                    <Body>
                      Ask “{part.question}” Have your reader point to a clue. {part.why}
                    </Body>
                  </>
                )}
                {spell.right && meaning.right && (
                  <Body>
                    {repeated
                      ? 'Try spotting the pattern in another book.'
                      : 'Try a different word on another day to see what sticks.'}
                  </Body>
                )}
                <Text style={{ fontWeight: '700', fontSize: 15, color: C.greenDark }}>
                  {ready ? 'Ready to revisit' : 'Next review · ' + due}
                </Text>
              </View>
            );
          })}
          {active.length > 2 && (
            <Button
              secondary
              label={expand ? 'Show fewer patterns' : 'See all practiced patterns'}
              onPress={() => setExpand(!expand)}
            />
          )}
          <Body>
            {waiting
              ? 'No reviews due. Pick a favorite or take a break.'
              : 'The next suggested lesson is ' + next.lesson.title + '.'}{' '}
            These checks describe practice. They cannot establish a reading level or a diagnosis.
          </Body>
        </>
      )}
    </View>
  );
}
