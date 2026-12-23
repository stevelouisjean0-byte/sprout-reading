import React, { useEffect, useEffectEvent } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Vocabulary, Settings } from './types';
import { readerPalette, readerFontFamily } from './ReadingComfortSheet';
import { Icon } from './Artwork';
import { Button, F, R, IconButton, Text } from './ui';
import { recordedWord } from './spoken-library';
import { useReadingVoice } from './useReadingVoice';

type Props = {
  storyId: string;
  settings: Settings;
  saveError: boolean;
  word: Vocabulary;
  curated: boolean;
  saved: boolean;
  rate: number;
  onSave: () => void;
  onClose: () => void;
};

export function WordSheet({ storyId, settings, saveError, word, curated, saved, rate, onSave, onClose }: Props) {
  const { width } = useWindowDimensions();
  const palette = readerPalette(settings.theme);
  const size = Math.max(20, Math.min(34, settings.textSize));
  const prose = { color: palette.ink, fontFamily: readerFontFamily(settings.font), fontSize: size, lineHeight: size * (settings.lineSpacing ?? 1.55), letterSpacing: settings.letterSpacing ?? .2 };
  const compact = width < 600;
  const voice = useReadingVoice(`word:${word.word}`);
  const recording = recordedWord(word.word, storyId);
  const close = () => { voice.reset(); onClose(); };
  // The card says its word as it opens.
  const sayWord = useEffectEvent(() => { if (recording) void voice.playRecording([recording], rate, { auto: true }); });
  useEffect(() => { sayWord(); }, [word.word]);

  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <SafeAreaView edges={compact ? ['top'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: 'rgba(17,35,29,.42)', justifyContent: compact ? 'flex-end' : 'center', alignItems: 'center', padding: compact ? 0 : 28 }}>
      <Pressable accessible={false} focusable={false} onPress={close} style={{ position: 'absolute', inset: 0 }}/>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: palette.surface, borderRadius: R.xl, borderBottomLeftRadius: compact ? 0 : R.xl, borderBottomRightRadius: compact ? 0 : R.xl, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: compact ? 20 : 30, paddingTop: 16, paddingBottom: 6 }}>
          <Text style={{ fontFamily: F.ui, fontSize: 13, letterSpacing: 1.1, fontWeight: '800', color: palette.accent }}>{curated ? 'WORD HELP' : 'PRONUNCIATION HELP'}</Text>
          <IconButton name="close" label="Close word help" onPress={close} color={palette.accent} style={{ backgroundColor: palette.soft, borderWidth: 0 }}/>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: compact ? 20 : 30, paddingTop: 4, paddingBottom: 28 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontWeight: '600', fontSize: 42, lineHeight: 51, color: palette.ink, marginBottom: 12 }}>{word.word}</Text>
          {recording ? <Pressable accessibilityRole="button" accessibilityLabel={voice.speaking ? 'Hear this word again' : 'Hear this word'} onPress={() => void voice.playRecording([recording], rate)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 9, alignSelf: 'flex-start', minHeight: 48, paddingLeft: 14, paddingRight: 18, borderRadius: 24, backgroundColor: palette.soft, opacity: pressed ? .65 : 1 })}>
            <Icon name="volume" size={20} color={palette.accent} weight={2.3}/>
            <Text style={{ fontFamily: F.display, fontSize: 16, lineHeight: 22, fontWeight: '600', color: palette.accent }}>{voice.speaking ? 'Hear it again' : 'Hear this word'}</Text>
          </Pressable> : <Text style={{ ...prose, color: palette.muted }}>Try reading this word together. It has no recording yet.</Text>}
          <View style={{ marginTop: 14, paddingTop: 16, borderTopWidth: 1, borderColor: palette.line, gap: 10 }}>
            {curated && <Text style={{ fontFamily: F.ui, fontSize: 14, fontWeight: '800', color: palette.muted }}>What it means</Text>}
            <Text style={prose}>{word.definition}</Text>
          </View>
          <View style={{ marginTop: 16, gap: 9 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 14, fontWeight: '800', color: palette.muted }}>{curated ? 'Try it in the story' : 'In this sentence'}</Text>
            <Text style={prose}>{word.hint}</Text>
          </View>
          {voice.error !== '' && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.noticeInk, marginTop: 20 }}>{voice.error}</Text>}
        </ScrollView>
        <SafeAreaView edges={compact ? ['bottom'] : []} style={{ paddingHorizontal: compact ? 20 : 30, paddingTop: 18, paddingBottom: compact ? 22 : 26, borderTopWidth: 1, borderColor: palette.line, backgroundColor: palette.canvas }}>
          {saved && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 24, fontWeight: '700', textAlign: 'center', color: palette.accent, marginBottom: 10 }}>{saveError ? 'This word may only stay until you close the app.' : 'Added to Saved words'}</Text>}
          {!saved
            ? <Button label="Save word" secondary={settings.theme === 'night'} icon="leaf" onPress={onSave}/>
            : <Button label="Done" secondary={settings.theme === 'night'} icon="check" onPress={close}/>}
        </SafeAreaView>
      </View>
    </SafeAreaView>
  </Modal>;
}
