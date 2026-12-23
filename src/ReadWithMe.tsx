import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from './Artwork';
import type { FollowView } from './read-with-me';
import type { readerPalette } from './ReadingComfortSheet';
import { F, R, Text } from './ui';

type Palette = ReturnType<typeof readerPalette>;
export type Turn = 'sprout' | 'reader';

/**
 * Who reads now. It moves by itself: Sprout reads the page, then it is the reader's turn. "I read" skips to the reader's
 * turn on every page. "Sprout reads" plays the page again.
 */
export function TurnSwitch({ turn, change, palette, disabled, listens }: { turn: Turn; change: (turn: Turn) => void; palette: Palette; disabled: boolean;
  /** The microphone follows along. Without it, "I read" is quiet reading. */
  listens: boolean }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel="Who reads" style={{ flexDirection: 'row', gap: 3, padding: 3, borderRadius: R.md + 3, backgroundColor: palette.soft }}>
    {([['sprout', 'Sprout reads', turn === 'sprout' ? 'volume' : 'mute'], ['reader', 'I read', listens ? 'mic' : 'book']] as const).map(([value, label, icon]) => {
      const chosen = turn === value;
      return <Pressable key={value} accessibilityRole="radio" accessibilityLabel={label} aria-checked={chosen} accessibilityState={{ checked: chosen, disabled }} disabled={disabled} onPress={() => { if (!chosen) change(value); }}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 44, paddingHorizontal: 8, borderRadius: R.md, borderWidth: 1.5, borderColor: chosen ? palette.accent : 'transparent', backgroundColor: chosen ? palette.surface : 'transparent', opacity: pressed ? .7 : 1 })}>
        <Icon name={icon} size={18} color={chosen ? palette.accent : palette.muted} weight={2.3}/>
        <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, fontWeight: '600', color: chosen ? palette.accent : palette.muted }}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

/** One calm line for each moment. None of them says a word was missed. */
export function readerHint(view: FollowView | undefined, status: 'idle' | 'requesting' | 'listening' | 'speaking', stopped: boolean, unrecorded: boolean) {
  if (unrecorded) return 'That word has no recording yet. Try it together.';
  if (status === 'speaking') return 'Listen, then keep reading.';
  if (view && view.at < 0) return 'That’s the whole page. Turn it when you’re ready.';
  if (status === 'requesting') return 'Getting ready…';
  if (status === 'idle') return stopped ? 'Listening stopped. You can keep reading.' : 'Your turn. Tap a word any time to hear it.';
  if (view?.waiting) return 'Take your time. Tap the word to hear it.';
  return view?.started ? 'I’m following along.' : 'Read out loud. I’ll follow along.';
}

/** How a word looks while a child reads. Words behind the reader are always full strength. */
export function followStyle(index: number, view: FollowView, live: boolean, palette: Palette) {
  const marked = view.marked.includes(index);
  if (live && index === view.at) return { backgroundColor: palette.spoken, color: palette.spokenInk };
  if (marked) return { backgroundColor: palette.practice, color: palette.practiceInk };
  return { backgroundColor: 'transparent', color: live && index >= view.done ? palette.dim : palette.ink };
}
