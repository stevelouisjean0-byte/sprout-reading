import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { pages } from './about';
import { Icon, StoryArt } from './Artwork';
import { APPLE_TERMS, FAMILY_PLAN, PAYMENT_HELP, bothPrices, freeCount, planKinds, planLabel, priceLine, terms, trialLine, waysToPay, type PlanKind } from './family-plan';
import { GrownUpQuestion, openPage } from './GrownUpQuestion';
import { useArrival } from './GroupsToday';
import { trialFacts } from './trial';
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
  const { load, active } = plan, prices = bothPrices(plan.offers);
  useEffect(() => { if (active === false) void load(); }, [active, load]);
  return <Pressable ref={target} accessibilityRole="button" onPress={open} style={({ pressed }) => [s.link, pressed && { opacity: .75 }]}>
    <View style={s.linkIcon}><Icon name={plan.active ? 'check' : 'book'} size={23} color={C.sunInk}/></View>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={s.linkTitle}>{FAMILY_PLAN.name}</Text>
      <Text style={s.small}>{plan.active ? `${plan.timer ? plan.timer.text : 'On'}. All ${total} stories are open.` : `Unlock all ${total} stories.${prices ? ` ${prices}.` : ''}`}</Text>
    </View>
    <Icon name="chevron-right" size={20} color={C.sunInk}/>
  </Pressable>;
}

/**
 * The way in for a parent: first on Today and in the Library, and on the welcome page. During the free days it is a small,
 * quiet timer. It never shows a price, and it leads only to the grown-up question.
 */
export function PlanCard({ total, timer, open }: { total: number; timer?: FamilyPlan['timer']; open: () => void }) {
  if (timer && !timer.ended) return <Pressable accessibilityRole="button" accessibilityLabel={`${timer.text}. For grown-ups: see the plan`} onPress={open}
    style={({ pressed }) => [s.timer, timer.soon && { backgroundColor: C.sunTint, borderColor: '#F4DC9C' }, pressed && { opacity: .7 }]}>
    <Icon name="clock" size={17} color={timer.soon ? C.sunInk : C.muted} weight={2.4}/>
    <Text style={[s.timerText, timer.soon && { color: C.sunInk, fontWeight: '800' }]}>{timer.text}</Text>
    <Icon name="chevron-right" size={15} color={timer.soon ? C.sunInk : C.muted} weight={2.6}/>
  </Pressable>;
  const top = timer?.ended ? timer.text + '. Parents:' : 'Parents, start here', title = `Open all ${total} stories`;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${top.replace(':', '')}. ${title}`} onPress={open} style={({ pressed }) => [s.link, s.card, pressed && { opacity: .75 }]}>
    <View style={s.linkIcon}><Icon name={timer?.ended ? 'lock' : 'book'} size={23} color={C.sunInk}/></View>
    <View style={{ flex: 1, gap: 1 }}>
      <Text style={s.overline}>{top}</Text>
      <Text style={s.linkTitle}>{title}</Text>
    </View>
    <Icon name="chevron-right" size={22} color={C.sunInk} weight={2.8}/>
  </Pressable>;
}

/**
 * From a card or a waiting story to the plan page in one step: a question for a grown-up, with no PIN to make first.
 * It shows the plan and nothing else. Settings and reports stay behind the PIN.
 */
export function PlanDoor({ plan, total, story, close }: { plan: FamilyPlan; total: number; story?: Story; close: () => void }) {
  const { width } = useWindowDimensions();
  const [step, setStep] = useState<'story' | 'question' | 'plan'>(story ? 'story' : 'question');
  const intro = story && waitingIntro(story);
  const sheet = step === 'plan';
  return <Modal visible transparent animationType={story ? 'fade' : 'slide'} accessibilityLabel={sheet ? FAMILY_PLAN.name : 'For grown-ups'} onRequestClose={close}>
    <View style={[s.backdrop, sheet ? { alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'center' } : undefined]}>
      {sheet ? <SafeAreaView edges={['top', 'bottom']} accessibilityViewIsModal style={{ width: width > 650 ? 600 : '100%', height: '100%', backgroundColor: C.white }}>
        <FamilyPlanPage plan={plan} total={total} close={close} back="Back to Sprout" asked/>
      </SafeAreaView>
        : <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 14 }}>
            <View accessibilityViewIsModal style={s.door}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Heading style={[s.panelTitle, { flex: 1 }]}>{step === 'story' && intro ? intro.title : 'For grown-ups'}</Heading>
                <IconButton name="close" label={step === 'story' && intro ? intro.stay : 'Back to Sprout'} onPress={close}/>
              </View>
              {step === 'story' && intro ? <>
                {intro.picture}
                <Text style={s.body}>{intro.text}</Text>
                <Button label={intro.stay} onPress={close} style={{ minHeight: 56 }}/>
                <Button secondary label="I’m a grown-up" onPress={() => setStep('question')}/>
              </> : <>
                <Text style={s.body}>This part is for a grown-up. No PIN needed.</Text>
                <GrownUpQuestion action="Go on" cancel={close} pass={() => setStep('plan')}/>
              </>}
            </View>
          </ScrollView>
        </KeyboardAvoidingView></SafeAreaView>}
    </View>
  </Modal>;
}

function Point({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 11, alignItems: 'flex-start' }}><View style={{ paddingTop: 3 }}><Icon name="check" size={18} color={C.green} weight={3}/></View><Text style={[s.body, { flex: 1 }]}>{children}</Text></View>;
}

function Step({ n, children }: { n: number; children: string }) {
  return <View accessible accessibilityLabel={`Step ${n}. ${children}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green }}><Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontSize: 16, lineHeight: 21, fontWeight: '600', color: C.white }}>{n}</Text></View>
    <Text style={[s.strong, { flex: 1, fontSize: 18, lineHeight: 25 }]}>{children}</Text>
  </View>;
}

type Next = { from: 'plan' | 'links'; action: string; go: () => string | void | Promise<string | void> };

/** Everything about the plan in one place, inside the parent area: what it opens, its price and terms, and how to start, restore or cancel it. */
export function FamilyPlanPage({ plan, total, close, back = 'Back to family settings', asked = false }: { plan: FamilyPlan; total: number; close: () => void; back?: string;
  /** The grown-up question was answered on the way in. */
  asked?: boolean }) {
  const { offers, active, step, load } = plan;
  const [picked, setPicked] = useState<PlanKind>('yearly');
  const kind = offers[picked] ? picked : planKinds.find(item => offers[item]) ?? picked, offer = offers[kind];
  const title = useArrival();
  useEffect(() => { void load(); }, [load]);
  // A PIN can be made by whoever holds the device first, so buying and web links ask one question more. Once is enough.
  const [next, setNext] = useState<Next>();
  const [passed, setPassed] = useState(asked);
  const [problem, setProblem] = useState('');
  const go = async (chosen: Next) => { setNext(undefined); setProblem(await chosen.go() ?? ''); };
  const ask = (chosen: Next) => { setProblem(''); if (passed) void go(chosen); else setNext(chosen); };
  const question = (from: Next['from']) => next?.from === from && <GrownUpQuestion key={next.action} action={next.action} cancel={() => setNext(undefined)} pass={() => { setPassed(true); void go(next); }}/>;
  const facts = plan.status && trialFacts(plan.status, plan.current && offers[plan.current] && priceLine(offers[plan.current]!), freeCount, plan.now);
  const trial = offer && trialLine(offer), waiting = step !== 'idle', note = plan.note || problem;
  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={s.header}>
      <IconButton name="chevron-left" label={back} onPress={close}/>
      <View ref={title} accessible accessibilityRole="header" accessibilityLabel={FAMILY_PLAN.name} tabIndex={-1} style={{ flex: 1, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as object : {}) }}><Text style={s.pageTitle}>{FAMILY_PLAN.name}</Text></View>
    </View>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }} keyboardShouldPersistTaps="handled"><View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', gap: 20 }}>
      {facts && <View style={[s.panel, { gap: 10, backgroundColor: C.sunTint, borderColor: '#F4DC9C' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="clock" size={22} color={C.sunInk} weight={2.4}/><Heading style={{ flex: 1, fontSize: 22, lineHeight: 28, color: C.sunInk }}>{facts.title}</Heading></View>
        <Text style={s.body}>{facts.text}</Text>
        {active && (plan.reminding ? <Text style={s.strong}>Reminders are on. This device tells you 3 days and 2 days before it ends.</Text>
          : <Button secondary label="Remind me before it ends" onPress={() => void plan.remind()}/>)}
      </View>}
      {active && <View style={[s.panel, { backgroundColor: C.mint, borderColor: C.mint }]}>
        <Heading style={s.panelTitle}>Your plan is on</Heading>
        <Text style={s.body}>All {total} stories are open for every reader on this device, and on other iPhones and iPads that use the same Apple Account.</Text>
      </View>}
      {!active && !facts && <View style={{ gap: 4 }}><Heading style={s.panelTitle}>Open all {total} stories</Heading><Text style={s.body}>Three short steps. Sprout needs no account.</Text></View>}

      {!active && <View style={s.panel}>
        {offer ? <>
          <Step n={1}>Choose a plan</Step>
          <View accessibilityRole="radiogroup" accessibilityLabel="Choose a plan" style={{ gap: 10 }}>{planKinds.map(item => {
            const one = offers[item], free = one && trialLine(one), on = item === kind;
            return one && <Pressable key={item} accessibilityRole="radio" aria-checked={on} accessibilityState={{ checked: on }} accessibilityLabel={`${planLabel[item]}. ${free ? free + ', then ' : ''}${priceLine(one)}`} disabled={waiting} onPress={() => setPicked(item)}
              style={({ pressed }) => [s.choice, on && s.chosen, pressed && { opacity: .8 }]}>
              <View style={[s.dot, on && { borderColor: C.green, backgroundColor: C.green }]}>{on && <Icon name="check" size={15} color={C.white} weight={3.4}/>}</View>
              <View style={{ flex: 1 }}><Text style={s.strong}>{planLabel[item]}</Text><Text style={s.price}>{priceLine(one)}</Text>{free && <Text style={s.strong}>{free} first</Text>}</View>
            </Pressable>;
          })}</View>
          <Step n={2}>Tap the yellow button</Step>
          {question('plan') || <Button sunny label={step === 'buying' ? 'Opening the App Store…' : trial ? `Start ${trial}` : 'Subscribe'} disabled={waiting} onPress={() => ask({ from: 'plan', action: 'Continue', go: () => plan.buy(kind) })} style={{ minHeight: 56 }}/>}
          <Step n={3}>Confirm on Apple’s screen</Step>
          <Text style={s.body}>Use Face ID, Touch ID or your Apple password. {trial ? 'You pay nothing today.' : ''}</Text>
          <View style={{ gap: 8 }}>
            <Text style={s.strong}>Ways to pay</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{waysToPay.map(way => <View key={way} style={s.way}><Text style={s.wayText}>{way}</Text></View>)}</View>
            <Text style={s.small}>Apple charges the payment method saved in your Apple Account. To use another one, open Settings on this device, tap your name, then Payment & Shipping.</Text>
            <Pressable accessibilityRole="link" onPress={() => ask({ from: 'plan', action: 'Open payment help', go: () => openPage(PAYMENT_HELP) })} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? .6 : 1 })}><Text style={s.webLink}>How to add a card, PayPal or gift card</Text></Pressable>
          </View>
          <Text style={s.small}>{terms(offer)}</Text>
        </> : step === 'loading' ? <View accessible accessibilityLabel="Asking the App Store for the price" style={{ alignItems: 'center', padding: 14, gap: 10 }}><ActivityIndicator color={C.green}/><Text style={s.small}>Asking the App Store for the price…</Text></View>
          : <Button secondary label="Try again" icon="refresh" disabled={waiting} onPress={() => void load()}/>}
      </View>}

      {!active && <View style={{ gap: 12 }}>
        <Text style={s.strong}>What you get</Text>
        <Point>All {total} stories, in all three reading groups</Point>
        <Point>New stories while you subscribe</Point>
        <Point>Every reader on this device</Point>
        <Point>Your family too, with Apple Family Sharing</Point>
      </View>}

      <View accessibilityLiveRegion="polite">{note !== '' && <Text style={s.strong}>{note}</Text>}</View>

      <View style={{ gap: 10 }}>
        {active && <Button secondary label="Switch or cancel the plan" icon="settings" disabled={waiting} onPress={() => void plan.manage()}/>}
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
  price: { fontFamily: F.display, fontSize: 24, lineHeight: 31, fontWeight: '600', color: C.greenDark },
  body: { fontFamily: F.ui, fontSize: 17, lineHeight: 26, color: C.ink },
  small: { fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: C.muted },
  strong: { fontFamily: F.ui, fontSize: 16, lineHeight: 24, fontWeight: '800', color: C.ink },
  webLink: { fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '800', color: C.green, textDecorationLine: 'underline' },
  timer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.white },
  timerText: { fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '700', color: C.muted, flexShrink: 1 },
  card: { paddingVertical: 11, borderWidth: 1, borderColor: '#F4DC9C' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 11, paddingHorizontal: 14, borderRadius: R.md, borderWidth: 2, borderColor: C.line, backgroundColor: C.white },
  chosen: { borderColor: C.green, backgroundColor: C.mint },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: C.lineDark, alignItems: 'center', justifyContent: 'center' },
  overline: { fontFamily: F.ui, fontSize: 13, lineHeight: 18, fontWeight: '800', color: C.sunInk },
  way: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.pill, backgroundColor: C.mint },
  wayText: { fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.greenDark },
  backdrop: { flex: 1, backgroundColor: '#163526A6' },
  door: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 16, padding: 20, borderRadius: R.xl, backgroundColor: C.white },
  link: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: R.lg, backgroundColor: C.sunTint },
  linkIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  linkTitle: { fontFamily: F.display, fontSize: 20, lineHeight: 26, color: C.ink },
});
