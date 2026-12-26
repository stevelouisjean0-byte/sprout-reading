import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Asset } from 'expo-asset';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Icon, SproutLogo, TrioWelcomeHero } from './Artwork';
import { useReadingVoice } from './useReadingVoice';
import { SoundCheck } from './SoundCheck';
import { welcomeLine } from './spoken-library';
import { C, F, R, Text } from './ui';
import { BROWSER_WARNING } from './progress-storage';

const welcomeVideo = require('../assets/video/welcome-loop.mp4');

const LEVEL_PILLS = [
  { label: 'Starting', dot: C.green },
  { label: 'Growing', dot: C.sunDark },
  { label: 'Stretching', dot: C.coral },
];

function NativeWelcomeFilm() {
  const [ready, setReady] = useState(false);
  const player = useVideoPlayer(welcomeVideo, p => { p.loop = true; p.muted = true; p.play(); });
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0 }]}>
    <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false}
      playsInline onFirstFrameRender={() => setReady(true)} surfaceType="textureView"
      accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
  </View>;
}

// Expo's web player calls play() before its video element mounts. Let the
// browser start the muted loop, revealing it only once playback really starts.
function BrowserWelcomeFilm() {
  const [playing, setPlaying] = useState(false);
  return <video src={Asset.fromModule(welcomeVideo).uri} aria-hidden="true" autoPlay muted loop playsInline
    disablePictureInPicture onPlaying={() => setPlaying(true)} onError={() => setPlaying(false)}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
      pointerEvents: 'none', opacity: playing ? 1 : 0 }} />;
}

const WelcomeFilm = Platform.OS === 'web' ? BrowserWelcomeFilm : NativeWelcomeFilm;

/**
 * The welcome gate: Milo, Luna & Bibi greet the reader at the entrance to the
 * storybook park. The looping welcome film plays over the painted hero art,
 * which stays on screen as the poster if the film cannot play.
 */
export function WelcomeScreen({ onStart, onParent, onPlan, quiet, storageWarning }: {
  quiet?: boolean; storageWarning?: boolean; onStart: () => void; onParent?: () => void;
  /** Where the plan is sold and not on yet. */
  onPlan?: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  const short = height < (wide ? 550 : 740);
  const compact = width < 600 || short;
  // Keep the controls to the left of the characters, even on a rotated phone.
  const inset = compact ? 16 : 40;
  const column = wide ? Math.min(430, Math.max(212, width * .44 - inset)) : width - 2 * inset;
  const smallButtons = column < 310;
  const titleSize = Math.min(compact ? 50 : wide ? 58 : 66, Math.floor(column / 7));
  const voice = useReadingVoice('welcome');
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    let live = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => { if (live) setReduceMotion(reduce); }).catch(() => {});
    return () => { live = false; sub.remove(); };
  }, []);
  const levels = <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
    {LEVEL_PILLS.map(l => <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFFED', borderRadius: R.pill, paddingHorizontal: column < 330 ? 7 : 12, paddingVertical: 7 }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: l.dot }} />
      <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 19, fontWeight: '800', color: C.ink }}>{l.label}</Text>
    </View>)}
  </View>;

  return <View style={{ flex: 1, backgroundColor: C.forest }}>
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}><TrioWelcomeHero width={width} height={height} /></View>
    {!quiet && !reduceMotion && !wide && <WelcomeFilm/>}
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill} accessible={false}>
      <Defs>
        <LinearGradient id="welcomeTop" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0C2A1E" stopOpacity=".68" /><Stop offset=".55" stopColor="#0C2A1E" stopOpacity=".4" /><Stop offset="1" stopColor="#0C2A1E" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="welcomeBottom" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#08231A" stopOpacity="0" /><Stop offset=".42" stopColor="#08231A" stopOpacity=".67" /><Stop offset="1" stopColor="#08231A" stopOpacity=".94" />
        </LinearGradient>
        <LinearGradient id="welcomeLeft" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#08231A" stopOpacity=".76" /><Stop offset=".65" stopColor="#08231A" stopOpacity=".56" /><Stop offset="1" stopColor="#08231A" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {wide ? <Rect width={Math.min(width * .56, 680)} height={height} fill="url(#welcomeLeft)" /> : <>
        <Rect width={width} height={height * .38} fill="url(#welcomeTop)" />
        <Rect y={height * .57} width={width} height={height * .43} fill="url(#welcomeBottom)" />
      </>}
    </Svg>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, gap: short ? 10 : 20, paddingHorizontal: inset,
      paddingTop: short ? 12 : compact ? 26 : 44, paddingBottom: compact ? 12 : 38,
      justifyContent: 'space-between', alignItems: wide ? 'flex-start' : 'center' }}>
      <View style={{ alignItems: 'center', gap: short ? 4 : 10, width: column }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.white, paddingLeft: 8, paddingRight: 16, paddingVertical: 6, borderRadius: R.pill }}>
          <SproutLogo size={30} />
          <Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: 19, lineHeight: 24, color: C.greenDark }}>sprout</Text>
        </View>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '600', fontSize: titleSize, lineHeight: Math.ceil(titleSize * 1.14), color: C.white, textAlign: 'center', textShadowColor: 'rgba(8,35,26,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 }}>Sprout Reading</Text>
        <Text style={{ fontFamily: F.ui, fontSize: compact ? 17 : 19, lineHeight: 25, fontWeight: '700', color: '#FFF3CF' }}>A world in every story.</Text>
        {!wide && (storageWarning
          ? <Text accessibilityRole="alert" style={styles.warning}>{BROWSER_WARNING}</Text>
          : levels)}
      </View>
      <View style={{ alignItems: 'center', gap: compact ? 9 : 16, width: column }}>
        {wide && storageWarning && <Text accessibilityRole="alert" style={styles.warning}>{BROWSER_WARNING}</Text>}
        {!short && !storageWarning && <Text style={{ fontFamily: F.display, fontSize: compact ? 20 : 24, lineHeight: compact ? 24 : 29, fontWeight: '600', color: C.white, textAlign: 'center', maxWidth: compact ? 265 : 340 }}>Milo, Luna & Bibi can’t wait to read with you!</Text>}
        {wide && !short && levels}
        <Pressable accessibilityRole="button" accessibilityLabel="Start Reading" onPress={onStart}
          style={({ pressed }) => ({ width: '100%', maxWidth: 430, minHeight: short ? 54 : 68, borderRadius: 22, backgroundColor: C.sun, borderBottomWidth: 5, borderBottomColor: C.sunDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, transform: [{ translateY: pressed ? 2 : 0 }], opacity: pressed ? .95 : 1 })}>
          <Icon name="book" size={25} color={C.sunInk} weight={2.4} />
          <Text style={{ fontFamily: F.display, fontSize: 22, lineHeight: 28, fontWeight: '600', color: C.sunInk, flexShrink: 1, textAlign: 'center' }}>Start Reading</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={voice.speaking ? 'Stop welcome' : 'Hear welcome'}
            onPress={() => voice.speaking ? void voice.stop() : void voice.speak(welcomeLine)}
            style={({pressed}) => ({ flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: smallButtons ? 8 : 14, minHeight: 46, borderRadius: R.pill, backgroundColor: C.white, opacity: pressed ? .8 : 1 })}>
            <Icon name={voice.speaking ? 'pause' : 'volume'} size={19} color={C.greenDark}/>
            <Text style={{fontFamily:F.ui, fontSize:16, fontWeight:'700', color:C.greenDark, flexShrink:1}}>{voice.speaking ? 'Stop welcome' : 'Hear welcome'}</Text>
          </Pressable>
          {onParent && <Pressable accessibilityRole="button" accessibilityLabel="For grown-ups. Open grown-up area" onPress={() => { voice.reset(); onParent(); }}
            style={({ pressed }) => ({ minHeight: 46, paddingHorizontal: smallButtons ? 7 : 12, borderRadius: R.pill, backgroundColor: C.forest, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .65 : 1 })}>
            <Text style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '700', color: '#FFE9B0' }}>For grown-ups</Text>
          </Pressable>}
          {onPlan && <Pressable accessibilityRole="button" accessibilityLabel="Parents, start here. How to open every story" onPress={() => { voice.reset(); onPlan(); }}
            style={({ pressed }) => ({ flexDirection: 'row', gap: 7, minHeight: 46, paddingHorizontal: smallButtons ? 10 : 14, borderRadius: R.pill, backgroundColor: C.sunTint, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .75 : 1 })}>
            <Icon name="parent" size={18} color={C.sunInk} weight={2.4}/><Text style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '800', color: C.sunInk }}>Parents, start here</Text>
          </Pressable>}
        </View>
        {!!voice.error && <Text accessibilityRole="alert" style={{color:C.white, backgroundColor:C.forest, padding:8}}>{voice.error}</Text>}
        <SoundCheck playing={voice.speaking} stop={() => { if (voice.speaking) void voice.stop(); }}/>
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  warning: {
    fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'center',
    color: C.sunInk, backgroundColor: C.sunTint, maxWidth: 430, borderRadius: R.md, padding: 12,
  },
});
