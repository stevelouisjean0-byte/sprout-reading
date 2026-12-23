import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { pages, type Page } from './about';
import { GrownUpQuestion, openPage } from './GrownUpQuestion';
import { Button, C, F, Heading, Text } from './ui';

/** The privacy policy and help. Both leave the app, so a grown-up answers a question first. */
export function AboutSprout() {
  const [page, setPage] = useState<Page | null>(null);
  const open = async (id: Page) => {
    const problem = await openPage(pages[id].url);
    if (!problem) setPage(null);
    return problem;
  };
  return <View style={s.section}>
    <Heading style={s.title}>Privacy and help</Heading>
    <Text style={s.text}>Read how Sprout handles your family’s information, or find help. Both pages open in your web browser.</Text>
    <View style={s.row}>{(Object.keys(pages) as Page[]).map(id => <Button key={id} secondary label={pages[id].label} icon={id === 'privacy' ? 'lock' : 'book'} onPress={() => setPage(id)} style={s.button}/>)}</View>
    {page && <GrownUpQuestion key={page} action={'Open ' + pages[page].label.toLowerCase()} pass={() => open(page)} cancel={() => setPage(null)}/>}
  </View>;
}

const s = StyleSheet.create({
  section: { gap: 14 },
  title: { fontFamily: F.display, fontSize: 23, lineHeight: 30, fontWeight: '400' },
  text: { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: { flexGrow: 1 },
});
