import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from './Artwork';
import { groupsForToday, groupsHtml, groupsText, stillToSee, type GroupLine } from './group-plan';
import { copied, copyHelp, copyLabel, copyPage, preparePrint, printHelp, printPage } from './share-groups';
import type { PracticeResult, Reader } from './types';
import { Body, Button, C, F, Heading, IconButton, R, Text, shadow } from './ui';
import { lessons, spelling } from './word-path';

/** Keyboard and screen-reader users follow the page that just opened, then return to where they were. */
export function useArrival(active = true) {
  const target = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!active) return;
    if (Platform.OS === 'web') { target.current?.focus(); return; }
    // VoiceOver and TalkBack can only move to a view that is already on screen.
    const timer = setTimeout(() => { if (target.current) AccessibilityInfo.sendAccessibilityEvent(target.current, 'focus'); }, 150);
    return () => clearTimeout(timer);
  }, []);
  return target;
}

/** The way in from Family settings. Shown once there are at least two readers. */
export function GroupsLink({ open, returning }: { open: () => void; returning: boolean }) {
  const target = useArrival(returning);
  return <Pressable ref={target} accessibilityRole="button" onPress={open}
    style={({ pressed }) => [s.link, pressed && { opacity: .75 }]}>
    <View style={s.linkIcon}><Icon name="parent" size={23} color={C.skyInk}/></View>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={s.linkTitle}>Groups for today</Text>
      <Text style={s.small}>See who could work together, on what and why.</Text>
    </View>
    <Icon name="chevron-right" size={20} color={C.muted}/>
  </Pressable>;
}

function People({ rows }: { rows: GroupLine[] }) {
  return <View role="list" style={{ gap: 14 }}>
    {rows.map(row => <View key={row.id} role="listitem" style={{ gap: 1 }}>
      <Text style={s.name}>{row.name}</Text>
      <Text style={s.why}>{row.why}</Text>
      <Text style={s.small}>{row.detail}</Text>
      {row.note && <Text style={s.small}>{row.note}</Text>}
    </View>)}
  </View>;
}

/** Reads saved practice and never writes. Closing the page forgets the groups. */
export function GroupsToday({ readers, practices, close }: { readers: Reader[]; practices: PracticeResult[]; close: () => void }) {
  const title = useArrival();
  const [now, setNow] = useState(() => new Date());
  const [all, setAll] = useState(false);
  const [note, setNote] = useState('');
  const [blocked, setBlocked] = useState(false);
  const busy = useRef(false);
  const view = useMemo(() => groupsForToday(readers, practices, { all, now }), [readers, practices, all, now]);
  const html = useMemo(() => groupsHtml(view), [view]);

  // A classroom tablet can stay on this page overnight.
  useEffect(() => {
    const app = AppState.addEventListener('change', state => { if (state === 'active') setNow(new Date()); });
    return () => app?.remove();
  }, []);
  useEffect(() => preparePrint(html), [html]);
  useEffect(() => () => preparePrint(null), []);

  async function take(action: 'print' | 'copy') {
    if (busy.current) return;
    busy.current = true;
    setNote(''); setBlocked(false);
    const today = new Date();
    const current = groupsForToday(readers, practices, { all, now: today });
    setNow(today);
    try {
      if (action === 'print') await printPage(groupsHtml(current), 'Groups for today');
      else { await copyPage(groupsText(current), 'Groups for today'); setNote(copied); }
    } catch {
      setNote(action === 'print' ? printHelp : copyHelp);
      setBlocked(action === 'copy');
    } finally { busy.current = false; }
  }

  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={s.header}>
      <IconButton name="chevron-left" label="Back to family settings" onPress={close}/>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.overline}>Parent area</Text>
        <View ref={title} accessible accessibilityRole="header" accessibilityLabel="Groups for today" tabIndex={-1} style={s.titleBox}>
          <Text style={s.title}>Groups for today</Text>
        </View>
      </View>
    </View>
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.column}>
        <View style={{ gap: 5 }}>
          <Text style={s.date}>{view.date}</Text>
          <Body>{view.basis}</Body>
        </View>
        {view.cards.length > 0 ? <View style={{ gap: 12 }}>
          <View style={s.actions}>
            <Button secondary label="Print" onPress={() => void take('print')} style={s.action}/>
            <Button secondary label={copyLabel} onPress={() => void take('copy')} style={s.action}/>
          </View>
          <View accessibilityLiveRegion="polite">{note !== '' && <Text style={s.note}>{note}</Text>}</View>
          {blocked && Platform.OS === 'web' && <View style={s.copyBox}><Text selectable style={s.small}>{groupsText(view)}</Text></View>}
        </View> : <View style={s.card}>
          <Heading style={s.cardTitle}>No groups suggested today</Heading>
          <Body>{view.noEvidence.length === readers.length
            ? 'Groups appear after readers finish word lessons. Choose a reader in Family settings, then open their word lesson.'
            : 'Nothing in the newest results points to a group. Keep going with each reader’s next word lesson.'}</Body>
        </View>}

        {view.cards.map(card => <View key={card.key} style={s.card}>
          <View style={s.cardTop}>
            <View style={s.pattern} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
              <Text style={s.patternText}>{spelling(lessons.find(l => l.id === card.unit)!.focus)}</Text>
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Heading style={s.cardTitle}>{card.title}</Heading>
              <Text style={s.need}>{card.need}</Text>
            </View>
          </View>
          <People rows={card.readers}/>
          <View role="list" accessibilityLabel="Plan" style={s.plan}>
            {card.steps.map((step, i) => <View key={step} role="listitem" style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={s.stepNumber}>{i + 1}.</Text><Text style={s.step}>{step}</Text>
            </View>)}
          </View>
          {Platform.OS === 'web' && card.page !== undefined && <Button small quiet icon="download" label={'Open worksheet page ' + card.page}
            accessibilityLabel={`Open worksheet page ${card.page}, ${card.title}`} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
            onPress={() => window.open('/Sprout-Reading-at-home.pdf#page=' + card.page, '_blank', 'noopener,noreferrer')}/>}
        </View>)}

        {(view.more > 0 || all) && <View style={{ gap: 8 }}>
          {view.waiting.length > 0 && <Body>{stillToSee(view)}</Body>}
          <Button secondary label={all ? 'Show fewer groups' : view.more === 1 ? 'Show 1 more group' : `Show ${view.more} more groups`}
            onPress={() => setAll(!all)}/>
        </View>}

        {view.noGroup.length > 0 && <View style={s.list}>
          <Heading style={s.cardTitle}>Not in a group today</Heading>
          <People rows={view.noGroup}/>
        </View>}
        <View style={s.list}>
          <Heading style={s.cardTitle}>No evidence yet</Heading>
          {view.noEvidence.length > 0 && <View role="list" style={{ gap: 6 }}>
            {view.noEvidence.map(row => <View key={row.id} role="listitem"><Text style={s.name}>{row.name}</Text></View>)}
          </View>}
          <Text style={s.small}>{view.evidence}</Text>
        </View>
        <Text style={s.small}>{view.limits}</Text>
      </View>
    </ScrollView>
  </View>;
}

// Both needs share one look, and no color marks a reader.
const s = StyleSheet.create({
  link: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, borderRadius: R.lg,
    backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, boxShadow: shadow.card },
  linkIcon: { width: 46, height: 46, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: C.skyTint },
  linkTitle: { fontFamily: F.display, fontSize: 20, lineHeight: 26, color: C.ink },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 15, backgroundColor: C.white,
    borderBottomWidth: 1, borderColor: C.line },
  overline: { fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '800', color: C.green },
  // The title takes focus so it is announced. It is not a control, so it needs no focus ring in the browser.
  titleBox: { alignSelf: 'flex-start', ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as object : {}) },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 35, color: C.ink },
  page: { padding: 20, paddingBottom: 36, flexGrow: 1 },
  column: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: 20 },
  date: { fontFamily: F.display, fontSize: 19, lineHeight: 25, color: C.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  action: { flexGrow: 1, flexBasis: 130 },
  note: { fontFamily: F.ui, fontSize: 15, lineHeight: 22, fontWeight: '700', color: C.ink },
  copyBox: { padding: 14, borderRadius: R.md, borderWidth: 1.5, borderColor: C.lineDark, backgroundColor: C.white },
  card: { gap: 16, padding: 18, borderRadius: R.lg, backgroundColor: C.white, boxShadow: shadow.card },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  pattern: { minWidth: 54, minHeight: 54, paddingHorizontal: 10, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.skyTint },
  patternText: { fontFamily: F.display, fontSize: 24, lineHeight: 31, color: C.skyInk },
  cardTitle: { fontSize: 22, lineHeight: 28 },
  need: { fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '800', color: C.skyInk },
  name: { fontFamily: F.ui, fontSize: 17, lineHeight: 24, fontWeight: '800', color: C.ink },
  why: { fontFamily: F.ui, fontSize: 16, lineHeight: 23, color: C.ink },
  small: { fontFamily: F.ui, fontSize: 15, lineHeight: 22, color: C.muted },
  plan: { gap: 8, padding: 15, borderRadius: R.md, backgroundColor: C.paper },
  stepNumber: { fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '800', color: C.muted },
  step: { flex: 1, fontFamily: F.ui, fontSize: 16, lineHeight: 23, color: C.ink },
  list: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderColor: C.lineDark },
});
