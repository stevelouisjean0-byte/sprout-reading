import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Icon, SproutLogo, TrioWelcomeHero } from './Artwork';
import { useReadingVoice } from './useReadingVoice';
import { SoundCheck } from './SoundCheck';
import { welcomeLine } from './spoken-library';
import { C, F, R, Text } from './ui';

const welcomeVideo = require('../assets/video/welcome-loop.mp4');

const LEVEL_PILLS = [
  { label: 'Starting', dot: C.green },
  { label: 'Growing', dot: C.sunDark },
  { label: 'Stretching', dot: C.coral },
];

function WelcomeFilm() {
  const [ready, setReady] = useState(false);
  const player = useVideoPlayer(welcomeVideo, p => { p.loop = true; p.muted = true; p.play(); });
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: ready ? 1 : 0 }]}>
    <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false}
      playsInline onFirstFrameRender={() => setReady(true)} surfaceType="textureView"
      accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
  </View>;
}

/**
 * The welcome gate: Milo, Luna & Bibi greet the reader at the entrance to the
 * storybook park. The looping welcome film plays over the painted hero art,
 * which stays on screen as the poster if the film cannot play.
 */
export function WelcomeScreen({ onStart, onParent, quiet }: { quiet?: boolean; onStart: () => void; onParent?: () => void }) {
  const { width, height } = useWindowDimensions();
  const compact = width < 600;
  const voice = useReadingVoice('welcome');
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    let live = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => { if (live) setReduceMotion(reduce); }).catch(() => {});
    return () => { live = false; sub.remove(); };
  }, []);
  return <View style={{ flex: 1, backgroundColor: C.forest }}>
    <View style={StyleSheet.absoluteFill}><TrioWelcomeHero width={width} height={height} /></View>
    {!quiet && !reduceMotion && <WelcomeFilm/>}
    <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill} accessible={false}>
      <Defs>
        <LinearGradient id="welcomeTop" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0C2A1E" stopOpacity=".38" /><Stop offset="1" stopColor="#0C2A1E" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="welcomeBottom" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#08231A" stopOpacity="0" /><Stop offset="1" stopColor="#08231A" stopOpacity=".88" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height * .3} fill="url(#welcomeTop)" />
      <Rect y={height * .45} width={width} height={height * .55} fill="url(#welcomeBottom)" />
    </Svg>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, gap: 28, paddingHorizontal: compact ? 22 : 40, paddingTop: compact ? 30 : 44, paddingBottom: compact ? 26 : 38, justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.white, paddingLeft: 8, paddingRight: 16, paddingVertical: 6, borderRadius: R.pill }}>
          <SproutLogo size={30} />
          <Text style={{ fontFamily: F.display, fontWeight: '600', fontSize: 19, lineHeight: 24, color: C.greenDark }}>sprout</Text>
        </View>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '600', fontSize: compact ? 50 : 66, lineHeight: compact ? 56 : 74, color: C.white, textAlign: 'center', textShadowColor: 'rgba(8,35,26,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 }}>Sprout Reading</Text>
        <Text style={{ fontFamily: F.ui, fontSize: compact ? 17 : 19, lineHeight: 25, fontWeight: '700', color: '#FFF3CF', textAlign: 'center' }}>A world in every story.</Text>
      </View>
      <View style={{ alignItems: 'center', gap: 16, width: '100%' }}>
        <Text style={{ fontFamily: F.display, fontSize: compact ? 21 : 24, lineHeight: 29, fontWeight: '600', color: C.white, textAlign: 'center', maxWidth: 460 }}>Milo, Luna & Bibi can’t wait to read with you!</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {LEVEL_PILLS.map(l => <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFFFFFE6', borderRadius: R.pill, paddingHorizontal: 13, paddingVertical: 7 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: l.dot }} />
            <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 19, fontWeight: '800', color: C.ink }}>{l.label}</Text>
          </View>)}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Start Reading" onPress={onStart}
          style={({ pressed }) => ({ width: '100%', maxWidth: 430, minHeight: 68, borderRadius: 22, backgroundColor: C.sun, borderBottomWidth: 5, borderBottomColor: C.sunDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, transform: [{ translateY: pressed ? 2 : 0 }], opacity: pressed ? .95 : 1 })}>
          <Icon name="book" size={25} color={C.sunInk} weight={2.4} />
          <Text style={{ fontFamily: F.display, fontSize: 22, lineHeight: 28, fontWeight: '600', color: C.sunInk, flexShrink: 1, textAlign: 'center' }}>Start Reading</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={voice.speaking ? 'Stop welcome' : 'Hear welcome'}
          onPress={() => voice.speaking ? void voice.stop() : void voice.speak(welcomeLine)}
          style={({pressed}) => ({ flexDirection: 'row', gap: 9, alignItems: 'center', paddingHorizontal: 18, minHeight: 46, borderRadius: R.pill, backgroundColor: C.white, opacity: pressed ? .8 : 1 })}>
          <Icon name={voice.speaking ? 'pause' : 'volume'} size={19} color={C.greenDark}/>
          <Text style={{fontFamily:F.ui, fontSize:16, fontWeight:'700', color:C.greenDark}}>{voice.speaking ? 'Stop welcome' : 'Hear welcome'}</Text>
        </Pressable>
        {!!voice.error && <Text accessibilityRole="alert" style={{color:C.white, backgroundColor:C.forest, padding:8}}>{voice.error}</Text>}
        <SoundCheck playing={voice.speaking} stop={() => { if (voice.speaking) void voice.stop(); }}/>
        {onParent && <Pressable accessibilityRole="button" accessibilityLabel="Open grown-up area" onPress={() => { voice.reset(); onParent(); }}
          style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .65 : 1 })}>
          <Text style={{ fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '700', color: '#FFE9B0' }}>For grown-ups</Text>
        </Pressable>}
      </View>
    </ScrollView>
  </View>;
}
