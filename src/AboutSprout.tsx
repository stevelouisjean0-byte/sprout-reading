import React, { useState } from 'react';
import { Linking, StyleSheet, TextInput, View } from 'react-native';
import { answers, grownUpQuestion, pages, type Page } from './about';
import { Button, C, F, Heading, R, Text } from './ui';

/** The privacy policy and help. Both leave the app, so a grown-up answers a question first. */
export function AboutSprout() {
  const [page, setPage] = useState<Page | null>(null);
  const [question, setQuestion] = useState(() => grownUpQuestion());
  const [typed, setTyped] = useState('');
  const [notice, setNotice] = useState('');
  const ask = (next: Page | null) => { setPage(next); setQuestion(grownUpQuestion()); setTyped(''); setNotice(''); };
  const open = async () => {
    if (!page) return;
    if (!answers(question, typed)) { setQuestion(grownUpQuestion()); setTyped(''); setNotice('That was not the answer. Here is a new one.'); return; }
    const { url } = pages[page];
    try { await Linking.openURL(url); ask(null); }
    catch { setNotice('The page did not open. Visit ' + url.replace('https://', '') + ' in your browser.'); }
  };
  return <View style={s.section}>
    <Heading style={s.title}>Privacy and help</Heading>
    <Text style={s.text}>Read how Sprout handles your family’s information, or find help. Both pages open in your web browser.</Text>
    <View style={s.row}>{(Object.keys(pages) as Page[]).map(id => <Button key={id} secondary label={pages[id].label} icon={id === 'privacy' ? 'lock' : 'book'} onPress={() => ask(id)} style={s.button}/>)}</View>
    {page && <View style={s.card}>
      <Text style={s.strong}>Grown-ups only: what is {question.text}?</Text>
      <TextInput accessibilityLabel={'Answer to ' + question.text.replace('×', 'times')} value={typed} onChangeText={value => { setTyped(value.replace(/\D/g, '').slice(0, 3)); setNotice(''); }}
        keyboardType="number-pad" maxLength={3} autoComplete="off" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => void open()} style={s.input}/>
      {notice !== '' && <Text accessibilityLiveRegion="polite" style={s.text}>{notice}</Text>}
      <View style={s.row}><Button label={'Open ' + pages[page].label.toLowerCase()} onPress={() => void open()} style={s.button}/><Button quiet label="Stay in Sprout" onPress={() => ask(null)} style={s.button}/></View>
    </View>}
  </View>;
}

const s = StyleSheet.create({
  section: { gap: 14 },
  title: { fontFamily: F.display, fontSize: 23, lineHeight: 30, fontWeight: '400' },
  text: { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted },
  strong: { fontFamily: F.ui, fontSize: 17, lineHeight: 25, fontWeight: '800', color: C.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: { flexGrow: 1 },
  card: { gap: 12, padding: 18, borderRadius: R.lg, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  input: { minHeight: 52, maxWidth: 180, borderRadius: R.md, borderWidth: 1.5, borderColor: C.lineDark, backgroundColor: C.white, paddingHorizontal: 16, fontFamily: F.ui, fontSize: 20, color: C.ink },
});
