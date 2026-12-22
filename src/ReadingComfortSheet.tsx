import React from 'react';
import { Modal, Platform, Pressable, ScrollView, Switch, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ReadingComfort, Settings } from './types';
import { Icon } from './Artwork';
import { Button, C, F, IconButton } from './ui';

export function readerPalette(theme: ReadingComfort['theme'] = 'paper') {
  if (theme === 'night') return { canvas: '#14231F', surface: '#1B2E28', ink: '#F3F2E9', muted: '#B5C5BB', line: '#344B40', soft: '#263F33', accent: '#B9D7BF', matched: '#345649', matchText: '#EBF7EE', spoken: '#D7BA72', spokenInk: '#1D2924', notice: '#4C372A', noticeInk: '#F3D7BC' };
  if (theme === 'cream') return { canvas: '#F6F0E2', surface: '#FFFAEE', ink: '#403C2E', muted: '#665C45', line: '#E3D9C4', soft: '#EEE7D7', accent: '#425B3C', matched: '#DCE7CA', matchText: '#2E4926', spoken: '#F3D37A', spokenInk: '#3D3213', notice: '#F5DEC8', noticeInk: '#74452B' };
  return { canvas: '#F6F7F5', surface: '#FFFFFF', ink: '#182E29', muted: '#4B6058', line: '#DEE5DF', soft: '#EAF0E9', accent: '#173F35', matched: '#D6E9DC', matchText: '#174F38', spoken: '#EAD69F', spokenInk: '#3D3213', notice: '#F7EBDF', noticeInk: '#7C482D' };
}

export function readerFontFamily(font: ReadingComfort['font'] = 'book') {
  return font === 'simple' ? Platform.select({ ios: 'System', android: 'sans-serif', web: 'system-ui, sans-serif' })
    : Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' });
}

type Choice = { label: string; selected: boolean; onPress: () => void; font?: string };
function Choices({ label, choices, small = false }: { label: string; choices: Choice[]; small?: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const wrap = choices.length > 2 && width / fontScale < (small ? 435 : 360);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 4, gap: 3, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 13 }}>
    {choices.map(choice => <Pressable key={choice.label} accessibilityRole="button" accessibilityLabel={`${label}: ${choice.label}`} accessibilityState={{ selected: choice.selected }} onPress={choice.onPress}
      style={({ pressed }) => ({ flexGrow: 1, flexBasis: wrap ? (small ? '48%' : '100%') : 0, minHeight: 48, paddingHorizontal: 4, paddingVertical: 11, justifyContent: 'center', alignItems: 'center', borderRadius: 9, backgroundColor: choice.selected ? C.green : 'transparent', opacity: pressed ? .72 : 1 })}>
      <Text style={{ fontFamily: choice.font ?? F.ui, fontSize: small ? 14 : 16, lineHeight: small ? 20 : 24, fontWeight: choice.font ? '400' : '500', textAlign: 'center', color: choice.selected ? C.white : C.ink }}>{choice.label}</Text>
    </Pressable>)}
  </View>;
}

function Setting({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 11 }}>
    <Text style={{ fontFamily: F.ui, fontSize: 16, fontWeight: '600', lineHeight: 24, color: C.ink }}>{title}</Text>
    {children}
  </View>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 16, paddingTop: 18, marginTop: 18, borderTopWidth: 1, borderColor: C.line }}>
    <Text accessibilityRole="header" style={{ fontFamily: F.ui, fontSize: 14, fontWeight: '600', letterSpacing: 1.2, color: C.muted }}>{title}</Text>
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
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 600, maxHeight: compact ? '96%' : '92%', backgroundColor: C.white, borderRadius: 18, borderBottomLeftRadius: compact ? 0 : 18, borderBottomRightRadius: compact ? 0 : 18, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: compact ? 16 : 32, paddingTop: 14, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={{ fontFamily: F.ui, fontSize: 14, fontWeight: '600', letterSpacing: 1.2, color: C.muted }}>READING COMFORT</Text>
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 30, lineHeight: 38, letterSpacing: -.5, color: C.ink }}>Make reading easier</Text>
          </View>
          <IconButton name="close" label="Close reading comfort" onPress={onClose} style={{ backgroundColor: 'transparent', borderWidth: 0 }}/>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: compact ? 16 : 32, paddingTop: 25, paddingBottom: 30 }}>
          <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted, marginBottom: 20 }}>Try a setting to see how it looks.</Text>
          <View style={{ padding: compact ? 15 : 24, borderRadius: 14, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.canvas }}>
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
                    style={({ pressed }) => ({ flex: 1, minHeight: 90, padding: compact ? 6 : 13, borderRadius: 12, borderWidth: selected ? 2 : 1, borderColor: selected ? C.green : C.line, backgroundColor: swatch.canvas, opacity: pressed ? .72 : 1 })}>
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
                <Switch accessibilityLabel="Show one sentence at a time" value={settings.sentenceFocus ?? false} onValueChange={sentenceFocus => onChange({ sentenceFocus })} trackColor={{ false: '#CBD4CD', true: C.green }} thumbColor={C.white}/>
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
