import React from 'react';
import { Image } from 'react-native';
import { illustrations } from './story-covers';
import { pagePictures } from './story-pages';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type StoryArtProps = { id: string; width?: number; height?: number;
  /** The page being read. It shows the page's own picture once there is one. */
  page?: number };
type SizeProps = { size?: number };
type IconProps = { name: string; size?: number; color?: string; fill?: string; weight?: number };
const decorative = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };


/** Original storybook artwork, with all titles and controls as accessible live text. */
export function StoryArt({ id, width = 320, height = 210, page }: StoryArtProps) {
  const picture = (page === undefined ? undefined : pagePictures[id]?.[page]) ?? illustrations[id];
  if (picture) return <Image source={picture} style={{width,height}} resizeMode="cover" {...decorative}/>;
  return <Svg width={width} height={height} viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" {...decorative}>
    <Rect width="400" height="260" fill="#DCEDE1"/>
    <Circle cx="320" cy="35" r="100" fill="#C0DDC8"/><Circle cx="40" cy="240" r="115" fill="#C9E2D2"/>
    <Path d="M80 75Q140 55 200 95Q260 55 320 75V200Q260 180 200 220Q140 180 80 200Z" fill="#FDF8E8" stroke="#5B8C70" strokeWidth="7" strokeLinejoin="round"/>
    <Path d="M200 96V214M110 110Q150 104 173 123M110 140Q150 134 173 153M230 123Q265 103 290 110M230 153Q265 133 290 140" stroke="#A5BE9C" strokeWidth="6" fill="none" strokeLinecap="round"/>
    <Path d="M200 91V52M200 68Q164 72 161 36Q198 30 200 68M202 57Q201 23 238 24Q240 59 202 57Z" fill="#5E9B68" stroke="#5E9B68" strokeWidth="3"/>
  </Svg>;
}

export function SproutBuddy({size=160}:SizeProps) {
  return <Image source={require('../assets/illustrations/sprout-buddy-v2.png')} style={{width:size,height:size}} resizeMode="contain" {...decorative}/>;
}

/** Milo, Luna & Bibi group portrait, for badges and character-guided moments. */
export function TrioArt({size=96}:{size?:number}) {
  return <Image source={require('../assets/illustrations/trio-badge.jpg')} style={{width:size,height:size}} resizeMode="cover" {...decorative}/>;
}

/** Milo, Luna & Bibi at the storybook park gate, full-bleed welcome art. */
export function TrioWelcomeHero({width,height}:{width:number;height:number}) {
  if (width <= height) return <Image source={require('../assets/illustrations/trio-welcome-hero.jpg')} style={{width,height}} resizeMode="cover" {...decorative}/>;
  // Crop more of the tree than the bird on the right. Limit the shift so
  // Milo stays beside the controls when the viewport is almost square.
  const overflow = Math.max(0, height * 1920 / 846 - width);
  const left = -Math.min(overflow * .8, overflow / 2 + width * .09);
  return <Image source={require('../assets/illustrations/trio-welcome-wide.webp')} style={{width: width + overflow, height, left}} resizeMode="cover" {...decorative}/>;
}

/** Milo, Luna & Bibi on the path by the reading tree, home banner art. */
export function TrioHomeBanner() {
  return <Image source={require('../assets/illustrations/trio-home-banner.jpg')} style={{width:'100%',height:'100%'}} resizeMode="cover" {...decorative}/>;
}

export function SproutLogo({ size = 36 }: SizeProps) {
  return <Svg width={size} height={size} viewBox="0 0 48 48" {...decorative}>
    <Rect width="48" height="48" rx="15" fill="#1B7850" />
    <Path d="M9 23C15 21 20 22 24 25C28 22 33 21 39 23V37C33 35 28 36 24 39C20 36 15 35 9 37Z" fill="#F5F7DD" />
    <Path d="M24 26V37" stroke="#BAD5B3" strokeWidth="1.6" strokeLinecap="round" />
    <Path d="M24 25V16" stroke="#B8DCA6" strokeWidth="2.3" strokeLinecap="round" />
    <Path d="M24 20C15 21 12 14 14 10C21 9 26 14 24 20Z" fill="#98D1A0" />
    <Path d="M25 17C25 9 31 6 36 8C37 15 32 20 25 17Z" fill="#C7E5A0" />
    <Path d="M13 28Q18 27 21 29M27 29Q32 27 35 28M13 32Q18 31 21 33M27 33Q32 31 35 32" stroke="#BAD5B3" strokeWidth="1.5" strokeLinecap="round" fill="none" />
  </Svg>;
}

export function Icon({ name, size = 22, color = '#145A3D', fill = 'none', weight = 2.1 }: IconProps) {
  let paths: React.ReactNode;
  switch (name) {
    case 'home': paths = <><Path d="M3 10L12 3L21 10V20A1 1 0 0 1 20 21H15V14H9V21H4A1 1 0 0 1 3 20Z" /></>; break;
    case 'book': paths = <><Path d="M3 4C7 3 10 4 12 6C14 4 17 3 21 4V19C17 18 14 19 12 21C10 19 7 18 3 19ZM12 6V21" /><Path d="M6 8Q8 8 9 9M15 9Q17 8 18 8" /></>; break;
    case 'leaf': paths = <><Path d="M20 3C12 2 4 5 4 12C4 17 7 20 12 20C19 20 21 12 20 3Z" /><Path d="M3 21L15 9M10 14V9M10 14H15" /></>; break;
    case 'star': paths = <Path d="M12 3L14.8 8.7L21 9.6L16.5 14L17.6 20.2L12 17.3L6.4 20.2L7.5 14L3 9.6L9.2 8.7Z" />; break;
    case 'mic': paths = <><Rect x="9" y="2" width="6" height="13" rx="3" /><Path d="M5 10V12A7 7 0 0 0 19 12V10M12 19V22M8 22H16" /></>; break;
    case 'volume': paths = <><Path d="M3 9H7L12 5V19L7 15H3ZM16 8A6 6 0 0 1 16 16M19 5A10 10 0 0 1 19 19" /></>; break;
    case 'mute': paths = <><Path d="M3 9H7L12 5V19L7 15H3ZM16 8A6 6 0 0 1 16 16M4 3L21 21" /></>; break;
    case 'chevron-left': paths = <Path d="M15 5L8 12L15 19" />; break;
    case 'chevron-right': paths = <Path d="M9 5L16 12L9 19" />; break;
    case 'close': paths = <Path d="M6 6L18 18M18 6L6 18" />; break;
    case 'check': paths = <Path d="M5 12L10 17L20 6" />; break;
    case 'settings': paths = <><Path d="M10 3H14L15 6L18 7L21 6L23 10L20 12L20 15L22 18L19 21L16 19L13 20L11 23L7 21L8 18L6 15L3 14V10L6 9L7 6L6 3L10 3Z" transform="translate(1 0) scale(.88)" /><Circle cx="12" cy="12" r="3" /></>; break;
    case 'parent': paths = <><Circle cx="9" cy="7" r="3" /><Path d="M3 20V17C3 13 15 13 15 17V20" /><Circle cx="18" cy="10" r="2" /><Path d="M17 16C20 15 22 16 22 18V20" /></>; break;
    case 'search': paths = <><Circle cx="10.5" cy="10.5" r="7" /><Path d="M16 16L21 21" /></>; break;
    case 'play': paths = <Path d="M8 4L20 12L8 20Z" />; break;
    case 'pause': paths = <><Path d="M8 4V20M16 4V20" strokeWidth="4" /></>; break;
    case 'clock': paths = <><Circle cx="12" cy="12" r="9" /><Path d="M12 6V12L16 14" /></>; break;
    case 'lock': paths = <><Rect x="5" y="10" width="14" height="11" rx="2" /><Path d="M8 10V7A4 4 0 0 1 16 7V10M12 15V17" /></>; break;
    case 'plus': paths = <Path d="M12 4V20M4 12H20" />; break;
    case 'heart': paths = <Path d="M20.8 5.6C18.6 2.9 14.7 3.4 12 6.1C9.3 3.4 5.4 2.9 3.2 5.6C-1 10.8 6.9 17.8 12 21C17.1 17.8 25 10.8 20.8 5.6Z" />; break;
    case 'heart-filled': paths = <Path d="M20.8 5.6C18.6 2.9 14.7 3.4 12 6.1C9.3 3.4 5.4 2.9 3.2 5.6C-1 10.8 6.9 17.8 12 21C17.1 17.8 25 10.8 20.8 5.6Z" fill={color} />; break;
    case 'filter': paths = <><Path d="M3 7H8M12 7H21M3 17H14M18 17H21"/><Circle cx="10" cy="7" r="2"/><Circle cx="16" cy="17" r="2"/></>; break;
    case 'chevron-down': paths = <Path d="M5 9L12 16L19 9"/>; break;
    case 'chart': paths = <><Path d="M4 20H21M7 16V11M13 16V4M19 16V8"/></>; break;
    case 'flag': paths = <><Path d="M5 22V3M5 4C10 1 14 7 20 4V14C14 17 10 11 5 14" /></>; break;
    case 'refresh': paths = <><Path d="M20 9A8 8 0 0 0 6 5L3 8M3 3V8H8M4 15A8 8 0 0 0 18 19L21 16M16 16H21V21" /></>; break;
    case 'download': paths = <><Path d="M12 3V15M7 10L12 15L17 10M4 16V21H20V16" /></>; break;
    case 'saved': paths = <><Path d="M7 19A5 5 0 0 1 6.5 9A6.5 6.5 0 0 1 19 10.5A4.3 4.3 0 0 1 18 19Z" /><Path d="M9 13.5L11.5 16L15.5 11.5" /></>; break;
    case 'trash': paths = <><Path d="M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17" /></>; break;
    default: paths = <Circle cx="12" cy="12" r="8" />;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" {...decorative}>{paths}</Svg>;
}
