import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { pages } from './about';
import { Icon, StoryArt } from './Artwork';
import { APPLE_TERMS, FAMILY_PLAN, freeCount, priceLine, terms, trialLine } from './family-plan';
import { GrownUpQuestion, openPage } from './GrownUpQuestion';
import { useArrival } from './GroupsToday';
import type { Story } from './types';
import { Button, C, F, Heading, IconButton, R, Text } from './ui';
import type { FamilyPlan } from './useFamilyPlan';

/** The mark on a cover that waits for the plan. It is small and calm, and it never shows a price. */
export function PlanBadge() {
  return <View pointerEvents="none" accessible={false} style={{ position: 'absolute', left: 9, bottom: 9, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFF2' }}>
    <Icon name="lock" size={17} color={C.greenDark} weight={2.4}/>
  </View>;
}

/** What a child reads after tapping a story that waits for the plan. Another story comes first, and nothing is for sale here. */
export const waitingIntro = (story: Story) => ({
  title: story.title,
  text: 'A grown-up can open this story for you. Lots of other stories are ready right now.',
  stay: 'Pick another story',
  picture: <View accessible={false} style={{ width: 210, height: 140, borderRadius: R.lg, overflow: 'hidden', alignSelf: 'center', backgroundColor: story.themeColor }}><StoryArt id={story.id} width={210} height={140}/></View>,
});

/** The way in from Family settings. */
export function FamilyPlanLink({ plan, total, open, returning }: { plan: FamilyPlan; total: number; open: () => void; returning: boolean }) {
  const target = useArrival(returning);
  return <Pressable ref={target} accessibilityRole="button" onPress={open} style={({ pressed }) => [s.link, pressed && { opacity: .75 }]}>
    <View style={s.linkIcon}><Icon name={plan.active ? 'check' : 'book'} size={23} color={C.sunInk}/></View>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={s.linkTitle}>{FAMILY_PLAN.name}</Text>
      <Text style={s.small}>{plan.active ? `On. All ${total} stories are open.` : `${freeCount} stories are free. Open all ${total}.`}</Text>
    </View>
    <Icon name="chevron-right" size={20} color={C.sunInk}/>
  </Pressable>;
}

function Point({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 11, alignItems: 'flex-start' }}><View style={{ paddingTop: 3 }}><Icon name="check" size={18} color={C.green} weight={3}/></View><Text style={[s.body, { flex: 1 }]}>{children}</Text></View>;
}

type Next = { from: 'plan' | 'links'; action: string; go: () => string | void | Promise<string | void> };

/** Everything about the plan in one place, inside the parent area: what it opens, its price and terms, and how to start, restore or cancel it. */
export function FamilyPlanPage({ plan, total, close }: { plan: FamilyPlan; total: number; close: () => void }) {
  const { offer, active, step, load } = plan;
  const title = useArrival();
  useEffect(() => { void load(); }, [load]);
  // A PIN can be made by whoever holds the device first, so buying and web links ask one question more. Once is enough.
  const [next, setNext] = useState<Next>();
  const [passed, setPassed] = useState(false);
  const [problem, setProblem] = useState('');
  const go = async (chosen: Next) => { setNext(undefined); setProblem(await chosen.go() ?? ''); };
  const ask = (chosen: Next) => { setProblem(''); if (passed) void go(chosen); else setNext(chosen); };
  const question = (from: Next['from']) => next?.from === from && <GrownUpQuestion key={next.action} action={next.action} cancel={() => setNext(undefined)} pass={() => { setPassed(true); void go(next); }}/>;
  const trial = offer && trialLine(offer), waiting = step !== 'idle', note = plan.note || problem;
  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={s.header}>
      <IconButton name="chevron-left" label="Back to family settings" onPress={close}/>
      <View ref={title} accessible accessibilityRole="header" accessibilityLabel={FAMILY_PLAN.name} tabIndex={-1} style={{ flex: 1, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as object : {}) }}><Text style={s.pageTitle}>{FAMILY_PLAN.name}</Text></View>
    </View>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }} keyboardShouldPersistTaps="handled"><View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', gap: 20 }}>
      {active ? <View style={[s.panel, { backgroundColor: C.mint, borderColor: C.mint }]}>
        <Heading style={s.panelTitle}>Your plan is on</Heading>
        <Text style={s.body}>All {total} stories are open for every reader on this device, and on other iPhones and iPads that use the same Apple Account.</Text>
      </View> : <View style={{ gap: 12 }}>
        <Heading style={s.panelTitle}>Open every story</Heading>
        <Point>All {total} stories, in all three reading groups</Point>
        <Point>For every reader on this device</Point>
        <Point>On your other iPhones and iPads with the same Apple Account</Point>
      </View>}

      {!active && <View style={s.panel}>
        {offer ? <>
          <View style={{ gap: 2 }}><Text style={s.price}>{trial ?? priceLine(offer)}</Text>{trial && <Text style={s.body}>Then {priceLine(offer)}.</Text>}</View>
          {question('plan') || <Button sunny label={step === 'buying' ? 'Opening the App Store…' : trial ? `Start ${trial}` : 'Subscribe'} disabled={waiting} onPress={() => ask({ from: 'plan', action: 'Continue', go: plan.buy })} style={{ minHeight: 56 }}/>}
          <Text style={s.small}>{terms(offer)}</Text>
        </> : step === 'loading' ? <View accessible accessibilityLabel="Asking the App Store for the price" style={{ alignItems: 'center', padding: 14, gap: 10 }}><ActivityIndicator color={C.green}/><Text style={s.small}>Asking the App Store for the price…</Text></View>
          : <Button secondary label="Try again" icon="refresh" disabled={waiting} onPress={() => void load()}/>}
      </View>}

      <View accessibilityLiveRegion="polite">{note !== '' && <Text style={s.strong}>{note}</Text>}</View>

      <View style={{ gap: 10 }}>
        {active && <Button secondary label="Change or cancel the plan" icon="settings" disabled={waiting} onPress={() => void plan.manage()}/>}
        <Button secondary label={step === 'restoring' ? 'Checking…' : 'Restore purchases'} icon="refresh" disabled={waiting} onPress={() => void plan.restore()}/>
      </View>

      {!active && <View style={{ gap: 6 }}>
        <Text style={s.strong}>Always free</Text>
        <Text style={s.body}>{freeCount} stories, four in each reading group. Every word lesson and game, the word bank, worksheets, reports, and stories you write yourself.</Text>
      </View>}

      <View style={{ gap: 6 }}>
        <Text style={s.small}>Apple handles the payment. Sprout never sees your card, and it sends nothing about your readers.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
          {[['Terms of use', APPLE_TERMS], [pages.privacy.label, pages.privacy.url]].map(([label, url]) => <Pressable key={label} accessibilityRole="link" onPress={() => ask({ from: 'links', action: 'Open ' + label.toLowerCase(), go: () => openPage(url) })} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? .6 : 1 })}><Text style={s.webLink}>{label}</Text></Pressable>)}
        </View>
        {question('links')}
      </View>
    </View></ScrollView>
  </View>;
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line },
  pageTitle: { fontFamily: F.display, fontSize: 26, lineHeight: 33, color: C.ink },
  panel: { gap: 14, padding: 18, borderRadius: R.lg, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  panelTitle: { fontSize: 25, lineHeight: 32 },
  price: { fontFamily: F.display, fontSize: 30, lineHeight: 38, fontWeight: '600', color: C.greenDark },
  body: { fontFamily: F.ui, fontSize: 17, lineHeight: 26, color: C.ink },
  small: { fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: C.muted },
  strong: { fontFamily: F.ui, fontSize: 16, lineHeight: 24, fontWeight: '800', color: C.ink },
  webLink: { fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '800', color: C.green, textDecorationLine: 'underline' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: R.lg, backgroundColor: C.sunTint },
  linkIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  linkTitle: { fontFamily: F.display, fontSize: 20, lineHeight: 26, color: C.ink },
});
