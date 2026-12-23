import React, { useState } from 'react';
import { Linking, StyleSheet, TextInput, View } from 'react-native';
import { answers, grownUpQuestion } from './about';
import { Button, C, F, R, Text } from './ui';

/**
 * One question before anything that leaves Sprout or costs money. `pass` runs only after the right answer, and what
 * it returns is shown here as a note.
 */
export function GrownUpQuestion({ action, pass, cancel }: { action: string; pass: () => string | void | Promise<string | void>; cancel: () => void }) {
  const [question, setQuestion] = useState(() => grownUpQuestion());
  const [typed, setTyped] = useState('');
  const [notice, setNotice] = useState('');
  const submit = async () => {
    if (!answers(question, typed)) { setQuestion(grownUpQuestion()); setTyped(''); setNotice('That was not the answer. Here is a new one.'); return; }
    setNotice(await pass() ?? '');
  };
  return <View style={s.card}>
    <Text style={s.strong}>Grown-ups only: what is {question.text}?</Text>
    <TextInput accessibilityLabel={'Answer to ' + question.text.replace('×', 'times')} value={typed} onChangeText={value => { setTyped(value.replace(/\D/g, '').slice(0, 3)); setNotice(''); }}
      keyboardType="number-pad" maxLength={3} autoComplete="off" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => void submit()} style={s.input}/>
    {notice !== '' && <Text accessibilityLiveRegion="polite" style={s.text}>{notice}</Text>}
    <View style={s.row}><Button label={action} onPress={() => void submit()} style={s.button}/><Button quiet label="Stay in Sprout" onPress={cancel} style={s.button}/></View>
  </View>;
}

/** Opens a page in the web browser. Returns a note when it could not. Only called after the question. */
export async function openPage(url: string): Promise<string | void> {
  try { await Linking.openURL(url); }
  catch { return 'The page did not open. Visit ' + url.replace('https://', '') + ' in your browser.'; }
}

const s = StyleSheet.create({
  text: { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted },
  strong: { fontFamily: F.ui, fontSize: 17, lineHeight: 25, fontWeight: '800', color: C.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: { flexGrow: 1 },
  card: { gap: 12, padding: 18, borderRadius: R.lg, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  input: { minHeight: 52, maxWidth: 180, borderRadius: R.md, borderWidth: 1.5, borderColor: C.lineDark, backgroundColor: C.white, paddingHorizontal: 16, fontFamily: F.ui, fontSize: 20, color: C.ink },
});
