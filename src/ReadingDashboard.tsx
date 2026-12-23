import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { useArrival } from './GroupsToday';
import { ProfileLine } from './ReaderCards';
import { formatMinutes, readingTime } from './reading-flow';
import { storyName, addDays, addMonths, axisFor, daysBefore, daysFor, daysLabel, monthStart, noon, ranges, readingReport, reportHtml, reportLimits, reportProfile, reportText, type Bar, type Days, type RangeName, type ReadingReport } from './reading-report';
import { localDateKey } from './reading-engine';
import { copied, copyHelp, copyLabel, copyPage, preparePrint, printHelp, printPage } from './share-groups';
import type { PracticeResult, Reader, Session, Story } from './types';
import { Button, C, Chip, F, Heading, IconButton, R, Text } from './ui';

/** Kept while the grown-up area is open, and never saved. */
export type RangeChoice = { name: RangeName; custom?: Days };
type Records = { reader: Reader; sessions: Session[]; practices: PracticeResult[]; stories: Story[]; range: RangeChoice };
const useReport = ({ reader, sessions, practices, stories, range }: Records) => {
  const today = localDateKey();
  const days = daysFor(range.name, today, range.custom);
  const report = useMemo(() => readingReport(reader, sessions, practices, stories, days), [reader, sessions, practices, stories, days.start, days.end]);
  return { today, days, report };
};

function Facts({ report }: { report: ReadingReport }) {
  return <View style={s.facts}>{report.facts.map(fact => <View key={fact.key} accessible accessibilityLabel={`${fact.label}: ${fact.value}. ${fact.detail}`} style={[s.fact, fact.key === 'paper' && { flexBasis: '100%' }]}>
    <Text style={s.factLabel}>{fact.label}</Text><Text style={s.factValue}>{fact.value}</Text><Text style={s.small}>{fact.detail}</Text>
  </View>)}</View>;
}

/** One day against its goal. A chart with a single bar would say less than this line does. */
function Meter({ report }: { report: ReadingReport }) {
  const part = Math.min(1, report.seconds / (report.goal * 60));
  return <View accessible accessibilityLabel={`${formatMinutes(report.seconds)} of ${report.goal} minutes`} style={{ gap: 8 }}>
    <View style={{ height: 14, borderRadius: 7, backgroundColor: C.mint, overflow: 'hidden' }}>{part > 0 && <View style={{ width: `${Math.max(3, part * 100)}%`, height: 14, borderRadius: 7, backgroundColor: C.green }}/>}</View>
    <Text style={s.small}><Text style={s.strong}>{formatMinutes(report.seconds)}</Text> of {report.goal} minutes</Text>
  </View>;
}

const PLOT = 148, LARGEST = 1.3;
/** Reading minutes by day, week or month. Tap or point anywhere above a bar, or step through with the arrows. */
function MinutesChart({ bars, goal, unit }: { bars: Bar[]; goal: number; unit: ReadingReport['unit'] }) {
  const [width, setWidth] = useState(0);
  // Labels grow with the phone's text size up to a limit, and the chart makes room for them. The line below it has no limit.
  const grow = Math.max(1, Math.min(LARGEST, useWindowDimensions().fontScale)), left = 32 * grow, foot = 26 * grow;
  const newest = bars.reduce((last, bar, i) => bar.seconds > 0 ? i : last, bars.length - 1);
  const [picked, pick] = useState(newest);
  const at = Math.min(picked, bars.length - 1), bar = bars[at];
  const daily = unit === 'day', right = daily ? 46 * grow : 4;
  const ticks = axisFor(Math.max(daily ? goal : 0, ...bars.map(item => item.seconds / 60))), top = ticks.at(-1)!;
  const plot = Math.max(0, width - left - right), band = plot / bars.length, thick = Math.max(2, Math.min(24, band - 2));
  const y = (minutes: number) => PLOT - minutes / top * (PLOT - 8);
  const choose = (x: number) => pick(Math.max(0, Math.min(bars.length - 1, Math.floor(x / Math.max(1, band)))));
  const every = Math.ceil(bars.length / Math.max(1, Math.floor(plot / ((daily && bars.length > 7 ? 34 : 48) * grow))));
  const shape = (item: Bar, i: number) => {
    const x = left + i * band + (band - thick) / 2, tip = Math.min(PLOT - 2, y(item.seconds / 60)), r = Math.min(4, thick / 2, PLOT - tip);
    return `M${x},${PLOT}V${tip + r}Q${x},${tip} ${x + r},${tip}H${x + thick - r}Q${x + thick},${tip} ${x + thick},${tip + r}V${PLOT}Z`;
  };
  const summary = `Bar chart of reading minutes by ${unit}. ${bars.filter(item => item.seconds > 0).length} of ${bars.length} ${unit}s have finished reading.${daily ? ` The daily goal is ${goal} minutes.` : ''}`;
  return <View style={{ gap: 6 }}>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height: PLOT + foot }}>
      {width > 0 && <>
        <Svg width={width} height={PLOT + 2} accessible={false}>
          {ticks.map(tick => <Line key={tick} x1={left} x2={left + plot} y1={y(tick)} y2={y(tick)} stroke={tick ? C.line : C.lineDark} strokeWidth={1}/>)}
          {bars.map((item, i) => item.seconds > 0 && <Path key={item.start} d={shape(item, i)} fill={i === at ? C.forest : C.green}/>)}
          {daily && <Line x1={left} x2={left + plot} y1={y(goal)} y2={y(goal)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="6 4"/>}
        </Svg>
        {ticks.map(tick => <Text key={tick} accessible={false} numberOfLines={1} maxFontSizeMultiplier={LARGEST} style={[s.axis, { left: 0, width: left - 7, top: y(tick) - 9 * grow, textAlign: 'right' }]}>{tick}</Text>)}
        {daily && <View style={{ position: 'absolute', left: left + plot + 6, top: Math.max(0, y(goal) - 17 * grow) }}><Text maxFontSizeMultiplier={LARGEST} style={[s.axis, { position: 'relative' }]}>Goal</Text><Text numberOfLines={1} maxFontSizeMultiplier={LARGEST} style={[s.axis, { position: 'relative', fontWeight: '800', color: C.ink }]}>{goal} min</Text></View>}
        {bars.map((item, i) => i % every === 0 && <Text key={item.start} accessible={false} numberOfLines={1} maxFontSizeMultiplier={LARGEST} style={[s.axis, { left: left + i * band + band / 2 - 24 * grow, width: 48 * grow, top: PLOT + 6, textAlign: 'center' }, i === at && { color: C.ink, fontWeight: '800' }]}>{item.axis}</Text>)}
        <View accessible accessibilityRole="image" accessibilityLabel={summary}
          onStartShouldSetResponder={() => true} onResponderGrant={event => choose(event.nativeEvent.locationX)} onResponderMove={event => choose(event.nativeEvent.locationX)}
          {...(Platform.OS === 'web' ? { onPointerMove: (event: { nativeEvent: { offsetX: number; pointerType?: string } }) => { if (event.nativeEvent.pointerType === 'mouse') choose(event.nativeEvent.offsetX); } } as object : {})}
          style={{ position: 'absolute', left, width: plot, top: 0, height: PLOT + foot }}/>
      </>}
    </View>
    <View style={s.readout}>
      <IconButton name="chevron-left" label={`Earlier ${unit}`} onPress={() => pick(Math.max(0, at - 1))} style={s.step}/>
      <View accessibilityLiveRegion="polite" style={{ flex: 1, alignItems: 'center' }}><Text style={[s.strong, { textAlign: 'center' }]}>{bar.label}</Text><Text style={[s.small, { textAlign: 'center' }]}>{bar.stories ? `${readingTime(bar.seconds)} · ${bar.stories} ${bar.stories === 1 ? 'story' : 'stories'}` : 'No finished reading'}</Text></View>
      <IconButton name="chevron-right" label={`Later ${unit}`} onPress={() => pick(Math.min(bars.length - 1, at + 1))} style={s.step}/>
    </View>
  </View>;
}

/** Pick a first day, then a last day. Days with finished reading have a dot. */
function Calendar({ today, value, change, read }: { today: string; value: Days; change: (days: Days) => void; read: ReadonlySet<string> }) {
  const [month, setMonth] = useState(monthStart(value.end));
  const [first, setFirst] = useState<string | null>(null);
  const blanks = noon(month).getDay(), length = noon(addDays(addMonths(month, 1), -1)).getDate();
  const press = (day: string) => {
    if (first === null) { setFirst(day); change({ start: day, end: day }); return; }
    const [start, end] = [first, day].sort();
    setFirst(null); change({ start, end });
  };
  const title = noon(month).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  return <View style={s.calendar}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <IconButton name="chevron-left" label="Earlier month" onPress={() => setMonth(addMonths(month, -1))} style={s.step}/>
      <Text accessibilityLiveRegion="polite" style={[s.strong, { flex: 1, textAlign: 'center' }]}>{title}</Text>
      {addMonths(month, 1) <= today ? <IconButton name="chevron-right" label="Later month" onPress={() => setMonth(addMonths(month, 1))} style={s.step}/> : <View style={{ width: 44 }}/>}
    </View>
    <View style={{ flexDirection: 'row' }}>{'SMTWTFS'.split('').map((letter, i) => <Text key={i} accessible={false} maxFontSizeMultiplier={1.5} style={[s.small, { flex: 1, textAlign: 'center' }]}>{letter}</Text>)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: blanks }, (_, i) => <View key={'blank' + i} style={s.cell}/>)}
      {Array.from({ length }, (_, i) => addDays(month, i)).map((day, i) => {
        const inside = day >= value.start && day <= value.end, edge = day === value.start || day === value.end, later = day > today;
        return <Pressable key={day} accessibilityRole="button" disabled={later} accessibilityState={{ selected: inside, disabled: later }} onPress={() => press(day)}
          accessibilityLabel={noon(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) + (read.has(day) ? ', finished reading' : '')}
          style={({ pressed }) => [s.cell, inside && { backgroundColor: C.mint }, day === value.start && s.cellStart, day === value.end && s.cellEnd, edge && { backgroundColor: C.green }, pressed && { opacity: .7 }]}>
          <Text maxFontSizeMultiplier={1.5} style={[s.day, later && { color: C.lineDark }, edge && { color: C.white, fontWeight: '800' }]}>{i + 1}</Text>
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: !read.has(day) ? 'transparent' : edge ? C.white : C.green }}/>
        </Pressable>;
      })}
    </View>
    <Text style={s.small}>{first === null ? 'Tap a first day, then a last day.' : 'Now tap the last day.'}</Text>
  </View>;
}

export function ReadingDashboard({ setRange, openReport, returning, ...records }: Records & { setRange: (range: RangeChoice) => void; openReport: () => void; returning: boolean }) {
  const { reader, sessions, practices, stories, range } = records;
  const { today, days, report } = useReport(records);
  const link = useArrival(returning);
  const before = daysBefore(range.name, days);
  const earlier = useMemo(() => readingReport(reader, sessions, practices, stories, before), [reader, sessions, practices, stories, before.start, before.end]);
  const read = useMemo(() => new Set(sessions.filter(item => item.readerId === reader.id).map(item => localDateKey(new Date(item.completedAt)))), [sessions, reader.id]);
  return <View style={{ gap: 18 }}>
    <View style={{ gap: 6 }}><Heading style={s.title}>{reader.name}’s reading</Heading><ProfileLine reader={reader}/><Text accessibilityLiveRegion="polite" style={s.small}>{daysLabel(days)}</Text></View>
    <View accessibilityLabel="Dates" style={s.chips}>{ranges.map(name => <Chip key={name} label={name} selected={range.name === name} onPress={() => setRange(name === 'Custom' ? { name, custom: range.custom ?? days } : { name, custom: range.custom })}/>)}</View>
    {range.name === 'Custom' && <Calendar key={reader.id} today={today} value={days} read={read} change={custom => setRange({ name: 'Custom', custom })}/>}
    <Facts report={report}/>
    <View style={s.chart}>
      <Text accessibilityRole="header" style={s.chartTitle}>Reading minutes {report.count === 1 ? 'for the day' : `by ${report.unit}`}</Text>
      {report.count === 1 ? <Meter report={report}/> : report.seconds > 0 ? <MinutesChart key={days.start + days.end + reader.id} bars={report.bars} goal={report.goal} unit={report.unit}/>
        : <Text style={s.small}>No finished stories in these days yet.</Text>}
    </View>
    <Text style={s.small}>{range.name === 'Today' || range.name === 'Yesterday' ? 'The day before' : 'The matching days before'}, {daysLabel(before, false)}: {earlier.facts[1].value} {earlier.facts[1].value === '1' ? 'story' : 'stories'} and {readingTime(earlier.seconds)} of reading.</Text>
    <Pressable ref={link} accessibilityRole="button" onPress={openReport} style={({ pressed }) => [s.open, pressed && { opacity: .75 }]}>
      <View style={{ flex: 1, gap: 2 }}><Text style={s.openTitle}>Open report</Text><Text style={s.small}>The same dates on one page, to print or share.</Text></View>
    </Pressable>
  </View>;
}

function Table({ head, rows, widths }: { head: string[]; rows: string[][]; widths: number[] }) {
  const { width, fontScale } = useWindowDimensions();
  // Very large text leaves no room for columns, so each row becomes a short list.
  if (width / fontScale < 230) return <View style={s.table}>{rows.map((row, n) => <View key={n} accessible style={[s.row, s.stacked, n === 0 && { borderTopWidth: 0 }]}>
    <Text style={[s.cellText, { fontWeight: '700' }]}>{row[0]}</Text>{row.slice(1).map((cell, i) => <Text key={i} style={s.cellText}>{head[i + 1]}: {cell}</Text>)}
  </View>)}</View>;
  const cellStyle = (i: number) => ({ flex: widths[i], textAlign: i ? 'right' as const : 'left' as const });
  return <View role="table" style={s.table}>
    <View role="row" style={[s.row, { borderTopWidth: 0 }]}>{head.map((cell, i) => <Text key={cell} role="columnheader" style={[s.cellText, s.headText, cellStyle(i)]}>{cell}</Text>)}</View>
    {rows.map((row, n) => <View key={n} role="row" style={s.row}>{row.map((cell, i) => <Text key={i} role={i ? 'cell' : 'rowheader'} style={[s.cellText, i === 0 && { fontWeight: '700' }, cellStyle(i)]}>{cell}</Text>)}</View>)}
  </View>;
}

/** Reads saved work and never writes. */
export function ReportPage({ close, ...records }: Records & { close: () => void }) {
  const { reader } = records;
  const { days, report } = useReport(records);
  const title = useArrival();
  const [note, setNote] = useState(''), [blocked, setBlocked] = useState(false);
  const busy = useRef(false);
  const html = useMemo(() => reportHtml(reader, report), [reader, report]);
  useEffect(() => preparePrint(html), [html]);
  useEffect(() => () => preparePrint(null), []);
  async function take(action: 'print' | 'copy') {
    if (busy.current) return;
    busy.current = true; setNote(''); setBlocked(false);
    try {
      if (action === 'print') await printPage(html, 'Reading report');
      else { await copyPage(reportText(reader, report), 'Reading report'); setNote(copied); }
    } catch { setNote(action === 'print' ? printHelp : copyHelp); setBlocked(action === 'copy'); }
    finally { busy.current = false; }
  }
  const active = report.bars.filter(bar => bar.stories > 0), heading = report.unit === 'day' ? 'Day by day' : report.unit === 'week' ? 'Week by week' : 'Month by month';
  return <View style={{ flex: 1, backgroundColor: C.paper }}>
    <View style={s.header}>
      <IconButton name="chevron-left" label="Back to family settings" onPress={close}/>
      <View ref={title} accessible accessibilityRole="header" accessibilityLabel={'Reading report for ' + reader.name} tabIndex={-1} style={{ flex: 1, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as object : {}) }}><Text style={s.pageTitle}>Reading report</Text></View>
    </View>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}><View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', gap: 22 }}>
      <View style={{ gap: 3 }}><Text style={s.title}>{reader.name}</Text><Text style={s.body}>{daysLabel(days)}</Text><Text style={s.small}>{reportProfile(reader)}</Text></View>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button secondary label="Print" onPress={() => void take('print')} style={{ flexGrow: 1, flexBasis: 130 }}/><Button secondary label={copyLabel} onPress={() => void take('copy')} style={{ flexGrow: 1, flexBasis: 130 }}/></View>
        <View accessibilityLiveRegion="polite">{note !== '' && <Text style={s.strong}>{note}</Text>}</View>
        {blocked && Platform.OS === 'web' && <View style={s.table}><Text selectable style={s.small}>{reportText(reader, report)}</Text></View>}
      </View>
      <Facts report={report}/>
      {active.length > 0 && <View style={{ gap: 10 }}><Heading style={s.section}>{heading}</Heading><Table widths={[1.15, 1.25, .75]} head={['When', 'Time', 'Stories']} rows={active.map(bar => [bar.label, readingTime(bar.seconds), String(bar.stories)])}/></View>}
      {report.finished.length > 0 && <View style={{ gap: 10 }}><Heading style={s.section}>Stories</Heading><Table widths={[1.6, .85, .95]} head={['Story', 'Finished', 'Questions']} rows={report.finished.map(item => [storyName(item), noon(item.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), `${item.correct} of ${item.total}`])}/></View>}
      {report.sightWords.length > 0 && <View style={{ gap: 6 }}><Heading style={s.section}>Sight words</Heading><Text style={s.body}>{report.sightWords.join(', ')}</Text></View>}
      {report.paper.length > 0 && <View style={{ gap: 10 }}><Heading style={s.section}>Patterns on paper</Heading><Table widths={[1, 1.3]} head={['Pattern', 'Your note']} rows={report.paper.map(item => [item.title, item.independent ? 'Wrote it independently' : 'Needed help'])}/></View>}
      <Text style={s.small}>{reportLimits}</Text>
    </View></ScrollView>
  </View>;
}

const s = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 23, lineHeight: 30, color: C.ink },
  small: { fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: C.muted },
  body: { fontFamily: F.ui, fontSize: 16, lineHeight: 24, color: C.ink },
  strong: { fontFamily: F.ui, fontSize: 15, lineHeight: 22, fontWeight: '800', color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fact: { flexGrow: 1, flexBasis: '43%', minWidth: 128, gap: 3, padding: 14, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  factLabel: { fontFamily: F.ui, fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.ink },
  factValue: { fontFamily: F.ui, fontSize: 28, lineHeight: 35, fontWeight: '800', color: C.greenDark },
  chart: { gap: 12, padding: 16, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  chartTitle: { fontFamily: F.ui, fontSize: 15, lineHeight: 22, fontWeight: '800', color: C.ink },
  axis: { position: 'absolute', fontFamily: F.ui, fontSize: 12, lineHeight: 17, color: C.muted },
  readout: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: C.line },
  step: { width: 44, height: 44, borderWidth: 0, backgroundColor: 'transparent' },
  calendar: { gap: 6, padding: 12, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  cell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center', gap: 2 },
  cellStart: { borderTopLeftRadius: 14, borderBottomLeftRadius: 14 },
  cellEnd: { borderTopRightRadius: 14, borderBottomRightRadius: 14 },
  day: { fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '700', color: C.ink },
  open: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 14, borderRadius: R.md, backgroundColor: C.mint },
  openTitle: { fontFamily: F.display, fontSize: 19, lineHeight: 25, color: C.greenDark },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line },
  pageTitle: { fontFamily: F.display, fontSize: 26, lineHeight: 33, color: C.ink },
  section: { fontSize: 21, lineHeight: 27 },
  table: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  stacked: { flexDirection: 'column', gap: 2 },
  cellText: { fontFamily: F.ui, fontSize: 15, lineHeight: 21, color: C.ink },
  headText: { fontSize: 13, lineHeight: 19, fontWeight: '800', color: C.muted },
});
