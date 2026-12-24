import React, { createContext, useContext } from 'react';
import { Text as RNText, View, Pressable, StyleSheet, Platform, type ViewStyle, type StyleProp, type TextStyle, type TextProps } from 'react-native';
import { Icon, SproutBuddy, TrioArt } from './Artwork';
import type { Level } from './types';

/** Storybook-garden palette. Text pairs are checked for WCAG AA contrast in docs/DESIGN.md. */
export const C = {
  ink: '#1C2B24', muted: '#55645B',
  green: '#1B7850', greenDark: '#145A3D', forest: '#0F3D2C',
  mint: '#DDF3E5', mintDeep: '#B5E2C6',
  paper: '#FBF6EB', sand: '#F4ECDB', line: '#E9E0CE', lineDark: '#D6CAB2', white: '#FFFFFF',
  sun: '#FFC94A', sunDark: '#DB9A0B', sunTint: '#FFF0C7', sunInk: '#5C3D00',
  coral: '#E8623D', coralTint: '#FDE4DA', coralInk: '#96391B',
  sky: '#4B9FE1', skyTint: '#DFEEFB', skyInk: '#1F4F85',
  // Earlier token names, kept so older call sites stay valid.
  peach: '#FDE4DA', blue: '#DFEEFB', gold: '#FFC94A',
};
export const R = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
export const shadow = {
  card: '0 1px 0 rgba(84,62,16,0.04), 0 8px 22px rgba(84,62,16,0.07)',
  lift: '0 14px 30px rgba(34,52,38,0.18)',
};
export const LEVEL: Record<Level, { dot: string; tint: string; ink: string }> = {
  Starting: { dot: C.green, tint: C.mint, ink: C.greenDark },
  Growing: { dot: C.sunDark, tint: C.sunTint, ink: C.sunInk },
  Stretching: { dot: C.coral, tint: C.coralTint, ink: C.coralInk },
};

/* ---------- Type ---------- */
const system = Platform.select({ ios: 'System', android: 'sans-serif', default: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' })!;
const stack = (name: string) => Platform.OS === 'web' ? `${name}, ${system}` : name;
/** Keys match the families registered by useFonts in App.tsx. One file per weight, so weight is chosen by family. */
export const fontFiles = {
  Fredoka_500Medium: require('../assets/fonts/Fredoka_500Medium.ttf'),
  Fredoka_600SemiBold: require('../assets/fonts/Fredoka_600SemiBold.ttf'),
  Nunito_600SemiBold: require('../assets/fonts/Nunito_600SemiBold.ttf'),
  Nunito_700Bold: require('../assets/fonts/Nunito_700Bold.ttf'),
  Nunito_800ExtraBold: require('../assets/fonts/Nunito_800ExtraBold.ttf'),
};
const FACE = {
  display: [stack('Fredoka_500Medium'), stack('Fredoka_600SemiBold')],
  ui: [stack('Nunito_600SemiBold'), stack('Nunito_700Bold'), stack('Nunito_800ExtraBold')],
};
export const F = { display: FACE.display[0], ui: FACE.ui[0] };
/** Set once by App after the font files load. When loading fails the app keeps the system fonts and their weights. */
export const fontState = { loaded: false };
type Token = 'ui' | 'display' | 'other';
const weightOf = (weight: TextStyle['fontWeight']) => weight === 'bold' ? 700 : weight === undefined || weight === 'normal' ? 400 : Number(weight) || 400;
function face(token: Token, weight: TextStyle['fontWeight']) {
  const n = weightOf(weight);
  if (token === 'display') return FACE.display[n >= 600 ? 1 : 0];
  return FACE.ui[n >= 700 ? 2 : n >= 600 ? 1 : 0];
}
const TextFont = createContext<Token | undefined>(undefined);

/**
 * App text. Use this instead of the React Native Text.
 * It picks the right font file for F.ui / F.display plus fontWeight (custom fonts must not be combined with
 * fontWeight on Android), gives unstyled text the interface font, and leaves any other family, such as the
 * reader's passage font, untouched. Nested text inherits from its parent.
 */
export function Text({ style, ...rest }: TextProps) {
  const parent = useContext(TextFont);
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const family = flat?.fontFamily;
  const token: Token = family === F.display ? 'display' : family === F.ui ? 'ui' : family !== undefined ? 'other' : parent ?? 'ui';
  let patch: TextStyle | undefined;
  if (token !== 'other') {
    const sets = family !== undefined || flat?.fontWeight !== undefined || parent === undefined;
    if (sets) patch = fontState.loaded ? { fontFamily: face(token, flat?.fontWeight), fontWeight: 'normal' }
      : token === 'display' ? { fontFamily: system, fontWeight: '700' } : { fontFamily: system };
    // Heading tracking in older call sites was tuned for a serif; the rounded display face needs almost none.
    if (token === 'display' && typeof flat?.letterSpacing === 'number' && flat.letterSpacing < -0.3) patch = { ...patch, letterSpacing: -0.3 };
  }
  return <TextFont.Provider value={token}><RNText {...rest} style={patch ? [style, patch] : style}/></TextFont.Provider>;
}

export const styles = StyleSheet.create({
  row: {flexDirection:'row',alignItems:'center'},
  between: {flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  body: {fontFamily:F.ui,fontSize:16,lineHeight:24,color:C.muted},
  title: {fontFamily:F.display,fontSize:26,lineHeight:33,color:C.ink},
  small: {fontFamily:F.ui,fontSize:14,lineHeight:21,color:C.muted},
  eyebrow: {fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'700',letterSpacing:1.1,color:C.green},
  card: {backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:R.lg,padding:22,boxShadow:shadow.card},
});

export function Label({children,style}:{children:React.ReactNode;style?:StyleProp<TextStyle>}) {
  return <Text style={[styles.eyebrow,style]}>{children}</Text>;
}
export function Heading({children,style}:{children:React.ReactNode;style?:StyleProp<TextStyle>}) {
  return <Text accessibilityRole="header" style={[styles.title,style]}>{children}</Text>;
}
export function Body({children,style}:{children:React.ReactNode;style?:StyleProp<TextStyle>}) {
  return <Text style={[styles.body,style]}>{children}</Text>;
}

/* ---------- Controls ---------- */
type ButtonProps = {label:string;onPress:()=>void;icon?:string;trailingIcon?:string;secondary?:boolean;quiet?:boolean;sunny?:boolean;small?:boolean;disabled?:boolean;style?:StyleProp<ViewStyle>;testID?:string;accessibilityLabel?:string};
/** A raised, pressable button. Primary is leaf green, `sunny` is the story call to action, `secondary` is white, `quiet` is text only. */
export function Button({label,onPress,icon,trailingIcon,secondary=false,quiet=false,sunny=false,small=false,disabled=false,style,testID,accessibilityLabel}:ButtonProps) {
  const fg=quiet?C.green:secondary?C.greenDark:sunny?C.sunInk:C.white;
  const bg=quiet?'transparent':secondary?C.white:sunny?C.sun:C.green;
  const lip=secondary?C.lineDark:sunny?C.sunDark:C.greenDark;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel??label} accessibilityState={{disabled}} onPress={onPress} disabled={disabled} style={({pressed})=>[{
    minHeight:small?44:52,paddingHorizontal:small?16:22,paddingVertical:small?8:11,borderRadius:small?14:R.md,
    flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,backgroundColor:bg,
    borderWidth:quiet?0:secondary?1.5:0,borderColor:secondary?C.line:bg,
    borderBottomWidth:quiet?0:4,borderBottomColor:lip,
    transform:[{translateY:pressed&&!quiet?2:0}],opacity:disabled?.42:pressed?(quiet?.6:.92):1,
  },style]}>
    {icon&&<Icon name={icon} size={small?18:20} color={fg} weight={2.4}/>}
    <Text style={{fontFamily:F.display,fontSize:small?15:17,lineHeight:small?20:23,fontWeight:'600',color:fg,flexShrink:1,textAlign:'center'}}>{label}</Text>
    {trailingIcon&&<Icon name={trailingIcon} size={small?17:19} color={fg} weight={2.4}/>}
  </Pressable>;
}
export function IconButton({name,label,onPress,style,disabled=false,color=C.greenDark}:{name:string;label:string;onPress:()=>void;style?:StyleProp<ViewStyle>;disabled?:boolean;color?:string}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[{
    width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center',
    backgroundColor:C.white,borderWidth:1.5,borderColor:C.line,opacity:disabled?.4:pressed?.65:1,transform:[{scale:pressed?.94:1}],
  },style]}><Icon name={name} size={21} color={color} weight={2.3}/></Pressable>;
}
export function Chip({label,selected=false,onPress,dot,accessibilityLabel=label,tight=false}:{label:string;selected?:boolean;onPress?:()=>void;dot?:string;accessibilityLabel?:string;tight?:boolean}) {
  return onPress?<Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected}} onPress={onPress} style={({pressed})=>({
    flexDirection:'row',alignItems:'center',gap:8,borderRadius:R.pill,paddingHorizontal:tight?13:17,paddingVertical:10,minHeight:44,
    borderWidth:1.5,borderColor:selected?C.green:C.line,backgroundColor:selected?C.green:C.white,opacity:pressed?.75:1,
  })}>
    {dot&&<View style={{width:9,height:9,borderRadius:5,backgroundColor:selected?C.white:dot}}/>}
    <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:21,fontWeight:'700',color:selected?C.white:C.ink}}>{label}</Text>
  </Pressable>
  :<View style={{borderRadius:R.pill,paddingHorizontal:11,paddingVertical:5,backgroundColor:C.mint}}><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'700',color:C.greenDark}}>{label}</Text></View>;
}
/** Small rounded status tag, for example a reading group. */
export function Pill({label,tint=C.mint,ink=C.greenDark,icon}:{label:string;tint?:string;ink?:string;icon?:string}) {
  return <View style={{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:6,borderRadius:R.pill,paddingHorizontal:11,paddingVertical:5,backgroundColor:tint}}>
    {icon&&<Icon name={icon} size={14} color={ink} weight={2.4}/>}
    <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'700',color:ink}}>{label}</Text>
  </View>;
}
const tones = {
  mint: {bg:C.mint,ink:C.greenDark}, sun: {bg:C.sunTint,ink:C.sunInk},
  sky: {bg:C.skyTint,ink:C.skyInk}, coral: {bg:C.coralTint,ink:C.coralInk},
};
export type Tone = keyof typeof tones;
export function Stat({value,label,icon,tone='mint'}:{value:string|number;label:string;icon:string;tone?:Tone}) {
  const t=tones[tone];
  return <View style={{flex:1,minWidth:92,padding:16,gap:9,borderRadius:R.lg,backgroundColor:t.bg}}>
    <View style={{width:38,height:38,borderRadius:19,alignItems:'center',justifyContent:'center',backgroundColor:C.white}}><Icon name={icon} size={20} color={t.ink} weight={2.3}/></View>
    <Text style={{fontFamily:F.display,fontSize:32,lineHeight:38,fontWeight:'600',color:t.ink}}>{value}</Text>
    <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:19,fontWeight:'600',color:t.ink}}>{label}</Text>
  </View>;
}
/** The reading mascot on a soft round badge. Decorative. */
export function BuddyBadge({size=72,tint=C.sunTint}:{size?:number;tint?:string}) {
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{width:size,height:size,borderRadius:size/2,backgroundColor:tint,alignItems:'center',justifyContent:'flex-end',overflow:'hidden'}}>
    <SproutBuddy size={size*.94}/>
  </View>;
}
/** Milo, Luna & Bibi on a soft round badge. Decorative. */
export function TrioBadge({size=72,tint=C.sunTint}:{size?:number;tint?:string}) {
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{width:size,height:size,borderRadius:size/2,backgroundColor:tint,alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
    <TrioArt size={size}/>
  </View>;
}
export function Empty({title,text,children}:{title:string;text:string;children?:React.ReactNode}) {
  return <View style={{alignItems:'center',paddingVertical:34,paddingHorizontal:24,gap:12,backgroundColor:C.white,borderRadius:R.xl,borderWidth:1,borderColor:C.line}}>
    <TrioBadge size={96}/>
    <Heading style={{fontSize:24,lineHeight:31,textAlign:'center',marginTop:4}}>{title}</Heading>
    <Body style={{maxWidth:430,textAlign:'center'}}>{text}</Body>{children}
  </View>;
}

/** How far large print may grow with the device's text size before its longest word would no longer fit on one line. */
export const wholeWords=(text:string,width:number,size:number)=>Math.max(1,width/(Math.max(...text.split(/[\s-]+/u).map(word=>word.length))*size*.62));
