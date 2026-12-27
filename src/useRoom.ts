import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A window shorter than this, once the safe areas are off, is drawn tight: an iPhone SE or a small Android phone. */
export const TIGHT = 700;
/** A window shorter than this is drawn snug: every iPhone with a notch that is not a Plus or a Max, and a tablet on its side. */
export const SNUG = 800;

/**
 * The room the app can draw in. The window's height counts the status bar, the notch and the home bar, and the
 * app draws in none of them, so a rule that asks "does this fit?" uses this height. In a browser the two are the same.
 * `snug` and `tight` say how closely an activity page should be drawn so a child never scrolls to find the next step.
 */
export function useRoom() {
  const { width, height: whole, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const height = whole - top - bottom;
  return { width, height, fontScale, snug: width < 600 || height < SNUG, tight: height < TIGHT };
}
