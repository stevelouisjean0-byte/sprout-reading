import React from 'react';
import { Modal, Platform, Pressable, ScrollView, Switch, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ReadingComfort, Settings } from './types';
import { Icon } from './Artwork';
import { Button, C, F, R, IconButton, Text } from './ui';

export function readerPalette(theme: ReadingComfort['theme'] = 'paper') {
  if (theme === 'night') return { canvas: '#10221B', surface: '#19302A', ink: '#F2F3EA', muted: '#B4C6BB', line: '#2F4A3E', soft: '#234035', accent: '#9EDDB5', lip: '#6FB58B', matched: '#2F5A45', matchText: '#EAF7EE', spoken: '#FFD566', spokenInk: '#1D2924', notice: '#4C372A', noticeInk: '#F3D7BC', dim: '#85998D', practice: '#2B4257', practiceInk: '#E3EEF8' };
  if (theme === 'cream') return { canvas: '#F6EDD8', surface: '#FFF9EA', ink: '#3A3426', muted: '#62583F', line: '#E4D8BD', soft: '#EDE3C8', accent: '#3F6B3A', lip: '#2C4F29', matched: '#DCE7C6', matchText: '#2C4F29', spoken: '#F6D77E', spokenInk: '#3D3213', notice: '#F5DEC8', noticeInk: '#74452B', dim: '#706951', practice: '#D9E3EA', practiceInk: '#2A4559' };
  return { canvas: '#FBF8F1', surface: '#FFFFFF', ink: '#1C2B24', muted: '#55645B', line: '#E9E0CE', soft: '#DDF3E5', accent: '#1B7850', lip: '#145A3D', matched: '#CFEBD9', matchText: '#145A3D', spoken: '#FFE08A', spokenInk: '#3D2C00', notice: '#FDE4DA', noticeInk: '#96391B', dim: '#69746D', practice: '#DCE9F8', practiceInk: '#1F4468' };
}

export function readerFontFamily(font: ReadingComfort['font'] = 'book') {
  return font === 'simple' ? Platform.select({ ios: 'System', android: 'sans-serif', web: 'system-ui, sans-serif' })
    : Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' });
}

type Choice = { label: string; selected: boolean; onPress: () => void; font?: string };
function Choices({ label, choices, small = false }: { label: string; choices: Choice[]; small?: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const wrap = choices.length > 2 && width / fontScale < (small ? 435 : 360);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 4, gap: 4, backgroundColor: C.sand, borderRadius: R.md + 2 }}>
    {choices.map(choice => <Pressable key={choice.label} accessibilityRole="button" accessibilityLabel={`${label}: ${choice.label}`} accessibilityState={{ selected: choice.selected }} onPress={choice.onPress}
      style={({ pressed }) => ({ flexGrow: 1, flexBasis: wrap ? (small ? '48%' : '100%') : 0, minHeight: 48, paddingHorizontal: 4, paddingVertical: 11, justifyContent: 'center', alignItems: 'center', borderRadius: R.sm + 2, backgroundColor: choice.selected ? C.green : 'transparent', opacity: pressed ? .72 : 1 })}>
      <Text style={{ fontFamily: choice.font ?? F.ui, fontSize: small ? 14 : 16, lineHeight: small ? 20 : 24, fontWeight: choice.font ? '400' : '700', textAlign: 'center', color: choice.selected ? C.white : C.ink }}>{choice.label}</Text>
    </Pressable>)}
  </View>;
}

function Setting({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 11 }}>
    <Text style={{ fontFamily: F.ui, fontSize: 16, fontWeight: '800', lineHeight: 24, color: C.ink }}>{title}</Text>
    {children}
  </View>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 16, paddingTop: 18, marginTop: 18, borderTopWidth: 1, borderColor: C.line }}>
    <Text accessibilityRole="header" style={{ fontFamily: F.ui, fontSize: 13, fontWeight: '800', letterSpacing: 1.1, color: C.green }}>{title}</Text>
    {children}
  </View>;
}

export function ReadingComfortSheet({ settings, onChange, onClose }: { settings: Settings; onChange: (patch: ReadingComfort) => void; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const compact = width < 600;
  const palette = readerPalette(settings.theme);
  const textSize = settings.textSize ?? 26;

  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <SafeAreaView edges={compact ? ['top'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: 'rgba(17,35,29,.42)', justifyContent: compact ? 'flex-end' : 'center', alignItems: 'center', padding: compact ? 0 : 28 }}>
      <Pressable accessible={false} focusable={false} onPress={onClose} style={{ position: 'absolute', inset: 0 }}/>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 600, maxHeight: compact ? '96%' : '92%', backgroundColor: C.white, borderRadius: R.xl, borderBottomLeftRadius: compact ? 0 : R.xl, borderBottomRightRadius: compact ? 0 : R.xl, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: compact ? 16 : 32, paddingTop: 14, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 13, fontWeight: '800', letterSpacing: 1.1, color: C.green }}>READING COMFORT</Text>
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 27, lineHeight: 34, color: C.ink }}>Make reading easier</Text>
          </View>
          <IconButton name="close" label="Close reading comfort" onPress={onClose} style={{ backgroundColor: 'transparent', borderWidth: 0 }}/>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: compact ? 16 : 32, paddingTop: 25, paddingBottom: 30 }}>
          <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted, marginBottom: 20 }}>Try a setting to see how it looks.</Text>
          <View style={{ padding: compact ? 16 : 24, borderRadius: R.lg, borderWidth: 1.5, borderColor: palette.line, backgroundColor: palette.canvas }}>
            <Text style={{ fontFamily: F.ui, fontSize: 13, letterSpacing: 1, color: palette.muted, marginBottom: 13 }}>YOUR PAGE</Text>
            <Text style={{ color: palette.ink, fontFamily: readerFontFamily(settings.font), fontSize: textSize, lineHeight: textSize * (settings.lineSpacing ?? 1.7), letterSpacing: settings.letterSpacing ?? .2 }}>Every little page is a new beginning.</Text>
          </View>

          <Section title="PAGE & LETTERS">
            <Setting title="Page color">
              <View style={{ flexDirection: 'row', gap: 11 }}>
                {(['paper', 'cream', 'night'] as const).map(theme => {
                  const swatch = readerPalette(theme);
                  const selected = (settings.theme ?? 'paper') === theme;
                  const label = theme.charAt(0).toUpperCase() + theme.slice(1);
                  return <Pressable key={theme} accessibilityRole="button" accessibilityLabel={`Page color: ${label}`} accessibilityState={{ selected }} onPress={() => onChange({ theme })}
                    style={({ pressed }) => ({ flex: 1, minHeight: 90, padding: compact ? 9 : 13, borderRadius: R.md, borderWidth: selected ? 3 : 1.5, borderColor: selected ? C.green : C.line, backgroundColor: swatch.canvas, opacity: pressed ? .72 : 1 })}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 25, lineHeight: 30, color: swatch.ink }}>Aa</Text>
                      {selected && <Icon name="check" size={17} color={swatch.accent}/>}
                    </View>
                    <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: swatch.ink, marginTop: 7 }}>{label}</Text>
                  </Pressable>;
                })}
              </View>
            </Setting>
            <Setting title="Letter style">
              <Choices label="Letter style" choices={(['book', 'simple'] as const).map(font => ({ label: font === 'book' ? 'Book letters' : 'Simple letters', selected: (settings.font ?? 'book') === font, font: readerFontFamily(font), onPress: () => onChange({ font }) }))}/>
            </Setting>
            <Setting title="Word size">
              <Choices label="Word size" small choices={[22, 26, 30, 34].map((size, index) => ({ label: ['Regular', 'Large', 'Larger', 'Largest'][index], selected: textSize === size, onPress: () => onChange({ textSize: size }) }))}/>
            </Setting>
          </Section>

          <Section title="SPACE & PACE">
            <Setting title="Space between letters">
              <Choices label="Space between letters" choices={[.2, .8, 1.5].map((letterSpacing, index) => ({ label: ['Regular', 'More', 'Most'][index], selected: (settings.letterSpacing ?? .2) === letterSpacing, onPress: () => onChange({ letterSpacing }) }))}/>
            </Setting>
            <Setting title="Space between lines">
              <Choices label="Space between lines" choices={[1.5, 1.7, 2.1].map((lineSpacing, index) => ({ label: ['Close', 'Roomy', 'Extra roomy'][index], selected: (settings.lineSpacing ?? 1.7) === lineSpacing, onPress: () => onChange({ lineSpacing }) }))}/>
            </Setting>
            <Setting title="Read-to-me speed">
              <Choices label="Read-to-me speed" choices={[.65, .82, 1].map((speechRate, index) => ({ label: ['Slow', 'Gentle', 'Normal'][index], selected: (settings.speechRate ?? .82) === speechRate, onPress: () => onChange({ speechRate }) }))}/>
            </Setting>
          </Section>

          <Section title="A LITTLE FOCUS">
            <View style={{ gap: 11 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
                <Text style={{ flex: 1, fontFamily: F.ui, fontSize: 17, fontWeight: '600', lineHeight: 25, color: C.ink }}>One sentence at a time</Text>
                <Switch accessibilityLabel="Show one sentence at a time" value={settings.sentenceFocus ?? false} onValueChange={sentenceFocus => onChange({ sentenceFocus })} trackColor={{ false: C.lineDark, true: C.green }} thumbColor={C.white}/>
              </View>
              <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted, paddingRight: 16 }}>Move through each sentence at your own pace with Previous and Next.</Text>
            </View>
          </Section>
        </ScrollView>
        <SafeAreaView edges={compact ? ['bottom'] : []} style={{ borderTopWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: compact ? 16 : 32, paddingTop: 17, paddingBottom: 20 }}>
          <Button label="Back to my story" icon="book" onPress={onClose}/>
        </SafeAreaView>
      </View>
    </SafeAreaView>
  </Modal>;
}
