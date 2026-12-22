import React from 'react';
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Vocabulary, Settings } from './types';
import { readerPalette, readerFontFamily } from './ReadingComfortSheet';
import { Icon } from './Artwork';
import { Button, C, F, IconButton } from './ui';
import { useReadingVoice } from './useReadingVoice';

type Props = {
  settings: Settings;
  saveError: boolean;
  word: Vocabulary;
  curated: boolean;
  saved: boolean;
  rate: number;
  onSave: () => void;
  onClose: () => void;
};

export function WordSheet({ settings, saveError, word, curated, saved, rate, onSave, onClose }: Props) {
  const { width } = useWindowDimensions();
  const palette = readerPalette(settings.theme);
  const size = Math.max(20, Math.min(34, settings.textSize));
  const prose = { color: palette.ink, fontFamily: readerFontFamily(settings.font), fontSize: size, lineHeight: size * (settings.lineSpacing ?? 1.55), letterSpacing: settings.letterSpacing ?? .2 };
  const compact = width < 600;
  const voice = useReadingVoice(`word:${word.word}`);
  const close = () => { voice.reset(); onClose(); };

  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <SafeAreaView edges={compact ? ['top'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: 'rgba(17,35,29,.42)', justifyContent: compact ? 'flex-end' : 'center', alignItems: 'center', padding: compact ? 0 : 28 }}>
      <Pressable accessible={false} focusable={false} onPress={close} style={{ position: 'absolute', inset: 0 }}/>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: palette.surface, borderRadius: 18, borderBottomLeftRadius: compact ? 0 : 18, borderBottomRightRadius: compact ? 0 : 18, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, paddingTop: 18, paddingBottom: 8 }}>
          <Text style={{ fontFamily: F.ui, fontSize: 14, letterSpacing: 1.5, fontWeight: '600', color: palette.muted }}>{curated ? 'WORD HELP' : 'PRONUNCIATION HELP'}</Text>
          <IconButton name="close" label="Close word help" onPress={close} style={{ backgroundColor: C.mint, borderWidth: 0 }}/>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: compact ? 20 : 30, paddingTop: 4, paddingBottom: 28 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 44, lineHeight: 54, letterSpacing: -.7, color: palette.ink, marginBottom: 16 }}>{word.word}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={voice.speaking ? 'Hear this word again' : 'Hear this word'} onPress={() => void voice.speak(word.word, rate)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', minHeight: 46, paddingRight: 16, opacity: pressed ? .65 : 1 })}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name="volume" size={20} color={palette.accent}/></View>
            <Text style={{ fontFamily: F.ui, fontSize: 16, fontWeight: '600', color: palette.accent }}>{voice.speaking ? 'Hear it again' : 'Hear this word'}</Text>
          </Pressable>
          <View style={{ marginTop: 14, paddingTop: 16, borderTopWidth: 1, borderColor: palette.line, gap: 10 }}>
            {curated && <Text style={{ fontFamily: F.ui, fontSize: 14, fontWeight: '600', color: palette.muted }}>What it means</Text>}
            <Text style={prose}>{word.definition}</Text>
          </View>
          <View style={{ marginTop: 16, gap: 9 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 14, fontWeight: '600', color: palette.muted }}>{curated ? 'Try it in the story' : 'In this sentence'}</Text>
            <Text style={prose}>{word.hint}</Text>
          </View>
          {voice.error !== '' && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: palette.noticeInk, marginTop: 20 }}>{voice.error}</Text>}
        </ScrollView>
        <SafeAreaView edges={compact ? ['bottom'] : []} style={{ paddingHorizontal: compact ? 20 : 30, paddingTop: 18, paddingBottom: compact ? 22 : 26, borderTopWidth: 1, borderColor: palette.line, backgroundColor: palette.canvas }}>
          {saved && <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 24, textAlign: 'center', color: palette.accent, marginBottom: 10 }}>{saveError ? 'This word may only stay until you close the app.' : 'Added to Saved words'}</Text>}
          {curated && !saved
            ? <Button label="Save word" secondary={settings.theme === 'night'} icon="leaf" onPress={onSave}/>
            : <Button label="Done" secondary={settings.theme === 'night'} icon="check" onPress={close}/>}
        </SafeAreaView>
      </View>
    </SafeAreaView>
  </Modal>;
}
