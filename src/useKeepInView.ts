import { useEffect, useEffectEvent, useRef } from 'react';
import { Platform, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type TextLayoutEvent, type View } from 'react-native';
import { scrollFor } from './scroll-for';

type Scroll = React.RefObject<React.ElementRef<typeof ScrollView> | null>;
type Line = { end: number; y: number; height: number };

/**
 * Keeps the line being read on the screen, for Sprout's voice and the child's. It moves only when that line is out
 * of sight, and a child who scrolls by hand stays in charge until the next page.
 */
export function useKeepInView(scroll: Scroll, page: string, word: number, start: number | undefined) {
  const body = useRef<React.ElementRef<typeof View>>(null), passage = useRef<React.ElementRef<typeof View>>(null);
  const lines = useRef<Line[]>([]);
  const seen = useRef({ offset: 0, room: 0, top: 0, byHand: false });
  useEffect(() => { seen.current.byHand = false; seen.current.offset = 0; }, [page]);
  const look = useEffectEvent(() => {
    const { byHand, offset, room, top } = seen.current;
    if (byHand || !scroll.current) return;
    const go = (y?: number) => { if (y !== undefined) scroll.current?.scrollTo({ y, animated: true }); };
    if (Platform.OS === 'web') {
      const frame = scroll.current.getScrollableNode() as unknown as HTMLElement | null, at = document.getElementById('word-' + word)?.getBoundingClientRect();
      if (!frame || !at) return;
      const shift = frame.scrollTop - frame.getBoundingClientRect().top;
      return go(scrollFor(at.top + shift, at.bottom + shift, frame.scrollTop, frame.clientHeight));
    }
    const line = lines.current.find(item => (start ?? 0) < item.end);
    if (!line || !body.current) return;
    passage.current?.measureLayout(body.current, (_x, y) => go(scrollFor(top + y + line.y, top + y + line.y + line.height, offset, room)), () => {});
  });
  useEffect(() => { if (word >= 0) look(); }, [word]);
  return {
    body, passage,
    onBody: (event: { nativeEvent: { layout: { y: number } } }) => { seen.current.top = event.nativeEvent.layout.y; },
    onTextLayout: (event: TextLayoutEvent) => {
      let end = 0;
      lines.current = event.nativeEvent.lines.map(line => ({ end: end += line.text.length, y: line.y, height: line.height }));
    },
    scrollProps: {
      scrollEventThrottle: 64,
      onLayout: (event: { nativeEvent: { layout: { height: number } } }) => { seen.current.room = event.nativeEvent.layout.height; },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { seen.current.offset = event.nativeEvent.contentOffset.y; },
      onScrollBeginDrag: () => { seen.current.byHand = true; },
    },
  };
}
