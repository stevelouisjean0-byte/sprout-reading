import { LIMITS } from './ten-minutes';
import {FamilyPath} from './WordPath';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GroupsLink, GroupsToday } from './GroupsToday';
import type { AppData, Level, ReadingComfort, Story } from './types';
import { Button, C, Chip, F, R, Heading, Text } from './ui';
import { readerFontFamily, readerPalette } from './ReadingComfortSheet';
import {CheckIn,SkillReport} from './Garden';
import {topics} from './growth';
import { Icon } from './Artwork';
import { buildLearningPlan } from './learning-plan';
import { ReadingDashboard, ReportPage, type RangeChoice } from './ReadingDashboard';
import { GradePicker, ReaderCards } from './ReaderCards';
import { ActivityGuide } from './LearningGoal';
import { familyActivity } from './family-activity';
import { listeningAllowed } from './listening-state';
import { OfflineManager } from './OfflineBooks';
import type { OfflineBooks } from './useOfflineBooks';
import { PracticeWordsReport, ReadWithMeSetting } from './PracticeWords';
import { ProfileCard } from './ProfileCard';
import { removeWord } from './practice-words';
import { readsAloud } from './reading-aloud';
import { FAMILY_PLAN } from './family-plan';
import { FamilyPlanLink, FamilyPlanPage } from './FamilyPlanPage';
import type { FamilyPlan } from './useFamilyPlan';
import { listensOnDevice } from './useReadingVoice';
import { APP_VERSION } from './about';
import { AboutSprout } from './AboutSprout';
import { localDateKey } from './reading-engine';
import { SWITCH_MINUTES } from './grown-up-session';
import { ParentGate } from './ParentGate';
import { ViewSwitch } from './ViewSwitch';

type Props = { askPin: boolean; toReader: () => void; edge: number; offline: OfflineBooks; family: FamilyPlan;
  /** Stories a reader can start now. `stories` is the whole library. */
  open: Story[];
  data: AppData; setData: React.Dispatch<React.SetStateAction<AppData>>; close: () => void; reset: () => void; saveError: string | null; stories: Story[]; onAddStory: () => void };
const activityNames: Record<string, string> = { ...topics, path:'Word lessons', phonics: 'Word families', sentences: 'Sentence studio', vocabulary: 'Word detective', alphabet:'ABCs', counting:'Counting', sight:'Sight words', builder:'Vocabulary builder' };
const cleanName = (value: string) => value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, 30);
const csvCell = (value: unknown) => {
  const raw = String(value ?? '');
  // Quoting alone does not prevent spreadsheet formula interpretation.
  const safe = /^[\s\u0000-\u001f\uFEFF]*[=+@-]/u.test(raw) || /^[\t\r\n]/u.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
};
/** All readers, both record kinds. Practice duration is blank because it is not recorded. */
export function createProgressCsv(data: AppData, stories: Story[]): string {
  let timeZone = 'Device local time';
  try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || timeZone; } catch { /* Local date remains available. */ }
  const readerName = (id: string) => data.readers.find((reader) => reader.id === id)?.name ?? 'Reader';
  const dates = (value: string) => {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? [date.toISOString(), localDateKey(date)] : [value, ''];
  };
  const records = [
    ...data.sessions.map((session) => ({ completedAt: session.completedAt, row: [
      'story_lesson', session.id, session.readerId, readerName(session.readerId), session.storyId,
      stories.find((story) => story.id === session.storyId)?.title ?? session.storyId,
      ...dates(session.completedAt), timeZone, String(session.seconds), String(session.correct), String(session.total), session.usedListening ? 'Yes' : 'No',
    ] })),
    ...(data.practices ?? []).map((practice) => ({ completedAt: practice.completedAt, row: [
      'practice_activity', practice.id, practice.readerId, readerName(practice.readerId), practice.activity,
      activityNames[practice.activity] ?? practice.activity, ...dates(practice.completedAt), timeZone,
      '', String(practice.correct), String(practice.total), '',
    ] })),
  ].sort((left, right) => Date.parse(left.completedAt) - Date.parse(right.completedAt));
  const rows = [[
    'Record kind', 'Record ID', 'Reader ID', 'Reader nickname', 'Story or activity ID', 'Story or activity title',
    'Completed at (UTC ISO 8601)', 'Completed local date', 'Reporting time zone', 'Reading seconds (story only)',
    'Correct on first attempt', 'Questions', 'Listening used (story only)',
  ], ...records.map((record) => record.row)];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}
export function ParentPanel({ askPin, toReader, edge, offline, data, setData, close, reset, saveError, stories, open, family, onAddStory }: Props) {
  const { width } = useWindowDimensions();
  const reader = data.readers.find((item) => item.id === data.activeReaderId) ?? data.readers[0];
  const [name, setName] = useState(reader.name);
  const [newName, setNewName] = useState('');
  const [saved, setSaved] = useState(false);
  const [groups, setGroups] = useState<'closed' | 'open' | 'returned'>('closed');
  const [report, setReport] = useState<'closed' | 'open' | 'returned'>('closed');
  const [range, setRange] = useState<RangeChoice>({ name: 'This week' });
  const [confirmClear, setConfirmClear] = useState(false);
  const [checkPin, setCheckPin] = useState(false);
  const erase = () => { reset(); close(); };
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const exportBusy = useRef(false);
  const readerSessions = useMemo(() => data.sessions.filter((session) => session.readerId === reader.id), [data.sessions, reader.id]);
  const readerPractices = useMemo(() => (data.practices ?? []).filter((practice) => practice.readerId === reader.id), [data.practices, reader.id]);
  const [planPage, setPlanPage] = useState<'closed' | 'open' | 'returned'>('closed');
  const library = stories.length - (data.customStories?.length ?? 0);
  const plan = buildLearningPlan(open, reader.level, readerSessions, readerPractices);
  const plannedStory = stories.find((story) => story.id === plan.storyId);
  const together = plannedStory && familyActivity(plannedStory, plan.focus);
  const comfort = {
    textSize: reader.comfort?.textSize ?? data.settings.textSize ?? 26,
    speechRate: reader.comfort?.speechRate ?? data.settings.speechRate ?? 0.82,
    theme: reader.comfort?.theme ?? data.settings.theme ?? 'paper',
    font: reader.comfort?.font ?? data.settings.font ?? 'book',
    letterSpacing: reader.comfort?.letterSpacing ?? data.settings.letterSpacing ?? 0.2,
    lineSpacing: reader.comfort?.lineSpacing ?? data.settings.lineSpacing ?? 1.7,
    sentenceFocus: reader.comfort?.sentenceFocus ?? data.settings.sentenceFocus ?? false,
  };
  const readerColors = readerPalette(comfort.theme);
  const previewPalette = { background: readerColors.canvas, text: readerColors.ink, border: readerColors.line, focus: readerColors.soft };
  const previewFont = readerFontFamily(comfort.font);
  useEffect(() => { setName(reader.name); setSaved(false); setNewName(''); setExportError(''); setConfirmClear(false); }, [reader.id]);
  const updateReader = (patch: Partial<typeof reader>) => setData((current) => ({ ...current, readers: current.readers.map((item) => item.id === reader.id ? { ...item, ...patch } : item) }));
  const updateComfort = (patch: ReadingComfort) => setData((current) => ({ ...current, readers: current.readers.map((item) => item.id === reader.id ? { ...item, comfort: { ...item.comfort, ...patch } } : item) }));
  const addReader = () => {
    const nickname = cleanName(newName).trim();
    if (!nickname || data.readers.length >= 8) return;
    const id = `reader-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setData((current) => current.readers.length >= 8 ? current : ({ ...current, activeReaderId: id, readers: [...current.readers, { id, name: nickname, level: 'Starting', goal: 10, avatar: 'sprout' }] }));
    setNewName('');
  };
  // Shown in place of the settings, inside the already unlocked parent modal. None of them changes saved work.
  if (planPage === 'open' || report === 'open' || (groups === 'open' && data.readers.length > 1)) {
    const back = () => { setPlanPage(planPage === 'open' ? 'returned' : 'closed'); setReport(report === 'open' ? 'returned' : 'closed'); setGroups(groups === 'open' ? 'returned' : 'closed'); };
    return <Modal visible animationType="slide" transparent accessibilityLabel={planPage === 'open' ? FAMILY_PLAN.name : report === 'open' ? 'Reading report' : 'Groups for today'} onRequestClose={back}>
      <View style={s.backdrop}>
        <SafeAreaView edges={['top', 'bottom']} style={[s.sheet, { width: width > 650 ? 600 : '100%' }]} accessibilityViewIsModal>
          {planPage === 'open' ? <FamilyPlanPage plan={family} total={library} close={back}/>
            : report === 'open' ? <ReportPage reader={reader} sessions={data.sessions} practices={data.practices ?? []} stories={stories} range={range} close={back}/>
            : <GroupsToday readers={data.readers} practices={data.practices ?? []} close={back}/>}
        </SafeAreaView>
      </View>
    </Modal>;
  }
  const exportProgress = async () => {
    if (exportBusy.current) return;
    exportBusy.current = true; setExporting(true); setExportError('');
    try {
      const csv = createProgressCsv(data, stories);
      if (Platform.OS === 'web') {
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url; anchor.download = 'sprout-reading-progress.csv';
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } else await Share.share({ title: 'Sprout Reading progress CSV', message: csv });
    } catch { setExportError('Your progress could not be exported. Please try again.'); }
    finally { exportBusy.current = false; setExporting(false); }
  };
  return <Modal visible animationType="slide" transparent accessibilityLabel="Family settings" onRequestClose={close}>
    <View style={s.backdrop}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close parent area" onPress={close} style={StyleSheet.absoluteFill} />
      <SafeAreaView edges={['top', 'bottom']} style={[s.sheet, { width: width > 650 ? 600 : '100%' }]} accessibilityViewIsModal>
        <View style={[s.header, { paddingRight: edge }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Lock parent area" onPress={close} style={({ pressed }) => [s.lock, { opacity: pressed ? 0.7 : 1 }]}>
            <Icon name="lock" size={17} color={C.greenDark} weight={2.4} /><Text maxFontSizeMultiplier={1.4} style={s.lockLabel}>Lock</Text>
          </Pressable>
          <ViewSwitch grownUp name={reader.name} onSwitch={toReader}/>
        </View>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 6 }}><Heading style={s.title}>Family settings</Heading><Text style={s.caption}>Switch views without the PIN for {SWITCH_MINUTES} minutes, or lock this area when you are done.</Text></View>
          {saveError && <View style={s.notice}><Text accessibilityLiveRegion="polite" style={s.noticeText}>{saveError}</Text></View>}
          {family.selling && <FamilyPlanLink plan={family} total={library} open={() => setPlanPage('open')} returning={planPage === 'returned'}/>}
          {data.readers.length > 1 && <GroupsLink open={() => setGroups('open')} returning={groups === 'returned'}/>}

          <View style={s.firstSection}>
            <View style={s.sectionHeading}><Heading style={s.sectionTitle}>Your readers</Heading><Text style={s.caption}>{data.readers.length} of 8 profiles</Text></View>
            <ReaderCards readers={data.readers} active={reader.id} select={id => setData((current) => ({ ...current, activeReaderId: id }))}/>
            <View style={s.field}>
              <Text style={s.fieldLabel}>Reader nickname</Text>
              <View style={s.inputRow}>
                <TextInput accessibilityLabel="Reader nickname" maxLength={30} value={name} onChangeText={(value) => { setName(cleanName(value)); setSaved(false); }} style={[s.input, { flex: 1 }]} placeholder="Reader nickname" placeholderTextColor={C.muted} />
                <Button secondary label={saved && !saveError ? 'Saved' : 'Save'} icon={saved ? 'check' : undefined} disabled={!name.trim()} onPress={() => { updateReader({ name: cleanName(name).trim() }); setSaved(true); }} style={s.compactButton} />
              </View>
            </View>
            <GradePicker reader={reader} change={grade => updateReader({ grade })}/>
            <View style={s.field}><Text style={s.fieldLabel}>Reading group for {reader.name}</Text><View style={s.chips}>{(['Starting', 'Growing', 'Stretching'] as Level[]).map((level) => <Chip key={level} label={level} selected={reader.level === level} onPress={() => updateReader({ level })} />)}</View><Text style={s.caption}>Starting has short sentences. Growing adds longer stories. Stretching includes more complex ideas. These are practice groups, not grade levels or reading assessments.</Text></View>
            {data.readers.length < 8 ? <View style={s.field}><Text style={s.fieldLabel}>Add another reader</Text><View style={s.inputRow}><TextInput accessibilityLabel="New reader nickname" value={newName} maxLength={30} onChangeText={(value) => setNewName(cleanName(value))} placeholder="New nickname" placeholderTextColor={C.muted} style={[s.input, { flex: 1 }]} onSubmitEditing={addReader} /><Button label="Add" disabled={!newName.trim()} onPress={addReader} style={s.compactButton} /></View></View> : <Text style={s.caption}>All eight local reader profiles are in use.</Text>}
          </View>

          <View style={s.section}>
            <ProfileCard key={reader.id} reader={reader} sessions={data.sessions} practices={readerPractices} words={data.words} stories={stories}/>
          </View>
          <View style={s.section}>
            <CheckIn key={reader.id} apply={level=>updateReader({level})}/>
          </View>
          <View style={s.section}>
            <FamilyPath key={reader.id} reader={reader} history={readerPractices} save={paper=>updateReader({paper})}/>
          </View>
          <View style={s.section}>
            <ReadingDashboard reader={reader} sessions={data.sessions} practices={data.practices ?? []} stories={stories} range={range} setRange={setRange} openReport={() => setReport('open')} returning={report === 'returned'}/>
          </View>
          <View style={s.section}>
            <ActivityGuide/>
          </View>
          <View style={s.section}>
            <SkillReport history={readerPractices.filter(p=>p.activity!=='path')} stories={stories}/>
            <PracticeWordsReport key={reader.id} reader={reader} stories={stories} remove={word => updateReader({ practiceWords: removeWord(reader.practiceWords, word) })}/>
            <View style={s.nextStep}>
              <Text style={s.fieldLabel}>A next step for {reader.name}</Text>
              <Text style={s.planTitle}>{plan.headline}</Text>
              <Text style={s.description}>{plan.reason}</Text>
              {plannedStory && together && <View style={s.suggestedStory}>
                <Icon name="book" size={19} color={C.green} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={s.fieldLabel}>Try this together</Text>
                  <Text style={s.suggestedTitle}>{plannedStory.title}</Text>
                  <Text style={s.description}>{together.practice} Ask “{together.question}”</Text>
                  <Text style={s.caption}>No microphone needed.</Text>
                </View>
              </View>}
              <Text style={s.caption}>For more practice, try {activityNames[plan.practiceActivity] ?? 'Reading practice'}. You choose the reading group.</Text>
            </View>
          </View>

          <View style={s.section}>
            <Heading style={s.sectionTitle}>Practice preferences</Heading>
            {([
              ['groupShelf','Start the library at this group','Opens Library on this reading group. Readers can still explore other levels.'],
              ['quiet','Calmer practice','Hide the garden and mascot motion. No change to scores or saved work.'],
              ['spanish','Spanish help · Ayuda en español','Show Spanish directions in games and little books. Reading and word examples stay in English.']
            ] as const).map(([key,title,detail])=><View key={key} style={s.switchRow}><View style={{flex:1,gap:5}}><Text style={s.fieldLabel}>{title}</Text><Text style={s.caption}>{detail}</Text></View><Switch accessibilityLabel={title} value={!!reader[key]} onValueChange={v=>updateReader({[key]:v})}/></View>)}
            <View style={s.field}>
              <Text style={s.fieldLabel}>Daily routine</Text>
              <View style={s.chips}>{LIMITS.map(minutes => <Chip key={minutes} label={minutes + ' min'}
                selected={(reader.minutes ?? 10) === minutes} onPress={() => updateReader({ minutes })} />)}</View>
              <Text style={s.caption}>Time for word practice and reading together. Audio and breaks pause the clock. Finish the page, then use paper.</Text>
            </View>
            <View style={s.field}><Text style={s.fieldLabel}>Reading goal for finished stories</Text><View style={s.chips}>{[5, 10, 15].map((goal) => <Chip key={goal} label={goal + ' minutes'} selected={reader.goal === goal} onPress={() => updateReader({ goal })} />)}</View></View>
          </View>

          <View style={s.section}>
            <View style={{ gap: 6 }}><Heading style={s.sectionTitle}>Reading comfort</Heading><Text style={s.caption}>Saved for {reader.name} on this device.</Text></View>
            <View style={s.field}><Text style={s.fieldLabel}>Story text size</Text><View style={s.chips}>{[22, 26, 30, 34].map((size, index) => <Chip key={size} label={['Regular', 'Large', 'Larger', 'Largest'][index]} selected={comfort.textSize === size} onPress={() => updateComfort({ textSize: size })} />)}</View></View>
            <View style={s.field}><Text style={s.fieldLabel}>Letter style</Text><View style={s.chips}>{(['book', 'simple'] as const).map((font) => <Chip key={font} label={font === 'book' ? 'Book' : 'Simple'} selected={comfort.font === font} onPress={() => updateComfort({ font })} />)}</View></View>
            <View style={s.field}><Text style={s.fieldLabel}>Reading background</Text><View style={s.chips}>{(['paper', 'cream', 'night'] as const).map((theme) => <Chip key={theme} label={theme.charAt(0).toUpperCase() + theme.slice(1)} selected={comfort.theme === theme} onPress={() => updateComfort({ theme })} />)}</View></View>
            <View style={[s.readingPreview, { backgroundColor: previewPalette.background, borderColor: previewPalette.border }]}>
              <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: previewPalette.text, opacity: 0.75 }}>Reading preview</Text>
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: comfort.textSize, color: previewPalette.text, lineHeight: comfort.textSize * comfort.lineSpacing, letterSpacing: comfort.letterSpacing, fontFamily: previewFont, backgroundColor: comfort.sentenceFocus ? previewPalette.focus : 'transparent' }}>A small lamp can help a lot.</Text>
                <Text style={{ fontSize: comfort.textSize, color: previewPalette.text, lineHeight: comfort.textSize * comfort.lineSpacing, letterSpacing: comfort.letterSpacing, fontFamily: previewFont, opacity: comfort.sentenceFocus ? 0.4 : 1 }}>One kind act can brighten a day.</Text>
              </View>
            </View>
            <View style={s.field}><Text style={s.fieldLabel}>Space between letters</Text><View style={s.chips}>{[0.2, 0.8, 1.5].map((letterSpacing, index) => <Chip key={letterSpacing} label={['Standard', 'More', 'Most'][index]} selected={comfort.letterSpacing === letterSpacing} onPress={() => updateComfort({ letterSpacing })} />)}</View></View>
            <View style={s.field}><Text style={s.fieldLabel}>Space between lines</Text><View style={s.chips}>{[1.5, 1.7, 2.1].map((lineSpacing, index) => <Chip key={lineSpacing} label={['Compact', 'Comfortable', 'Roomy'][index]} selected={comfort.lineSpacing === lineSpacing} onPress={() => updateComfort({ lineSpacing })} />)}</View></View>
            <View style={s.switchRow}><View style={{ flex: 1, gap: 5 }}><Text style={s.fieldLabel}>Focus on one sentence</Text><Text style={s.caption}>Keep one sentence prominent while reading.</Text></View><Switch accessibilityLabel={'Focus on one sentence for ' + reader.name} value={comfort.sentenceFocus} trackColor={{ false: C.lineDark, true: C.green }} thumbColor={C.white} onValueChange={(sentenceFocus) => updateComfort({ sentenceFocus })} /></View>
            <View style={s.field}><Text style={s.fieldLabel}>Read-to-me speed</Text><View style={s.chips}>{[0.65, 0.82, 1].map((speechRate, index) => <Chip key={speechRate} label={['Slow', 'Gentle', 'Normal'][index]} selected={comfort.speechRate === speechRate} onPress={() => updateComfort({ speechRate })} />)}</View></View>
          </View>

          <View style={s.section}>
            <Heading style={s.sectionTitle}>Your own stories</Heading>
            <Text style={s.description}>Add a passage and three questions for readers on this device.</Text>
            <Button secondary label="Add your own story" icon="plus" onPress={onAddStory} disabled={(data.customStories?.length ?? 0) >= 100} style={s.actionButton} />
            {(data.customStories?.length ?? 0) > 0 && <Text style={s.caption}>{data.customStories!.length} added {data.customStories!.length === 1 ? 'story' : 'stories'} stored on this device{data.customStories!.length >= 100 ? ' · The 100-story limit has been reached.' : '.'}</Text>}
          </View>

          <View style={s.section}>
            <OfflineManager stories={stories} offline={offline}/>
          </View>

          <View style={s.section}>
            <ReadWithMeSetting key={reader.id} reader={reader} on={readsAloud(reader)} available={listeningAllowed(Platform.OS)} change={on => updateReader({ readWithMe: on })}/>
          </View>

          {/* Where speech stays on the device, the switch above covers every kind of listening. */}
          {!listensOnDevice() && <View style={s.section}>
            {listeningAllowed(Platform.OS) ? <>
              <View style={s.switchRow}>
                <View style={{ flex: 1, gap: 6 }}><Heading style={s.sectionTitle}>Listening practice</Heading><Text style={s.caption}>Optional for all readers on this device.</Text></View>
                <Switch accessibilityLabel="Enable listening practice for this device" hitSlop={10} value={data.settings.voiceEnabled} trackColor={{ false: C.lineDark, true: C.green }} thumbColor={C.white} onValueChange={(voiceEnabled) => setData((current) => ({ ...current, settings: { ...current.settings, voiceEnabled } }))} />
              </View>
              <Text style={s.description}>Listening can highlight words as your child reads aloud. It can miss words and never affects scores. Your device’s speech service may process speech online.</Text>
              <Text style={s.caption}>Sprout saves no recordings or speech text. Grown-ups can see whether listening was used in the progress report.</Text>
            </> : <>
              <Heading style={s.sectionTitle}>Listening practice</Heading>
              <Text style={s.description}>Listening is off in the browser. You can still read aloud, use Read to me and get word help without a microphone.</Text>
            </>}
          </View>}

          <View style={s.section}>
            <Heading style={s.sectionTitle}>Data &amp; reports</Heading>
            <View style={s.field}><Text style={s.fieldLabel}>On this device</Text><Text style={s.description}>Reader profiles, comfort settings, worksheet notes, saved words, words to practice, stars, added stories, and results stay on this device or browser. They do not sync between devices. Clearing app or browser storage removes them.</Text></View>
            <View style={s.field}><Text style={s.fieldLabel}>Progress report</Text><Text style={s.caption}>Reading time includes active time in the story, across resumed visits. It excludes read-to-me playback, question time, and time in the background. Completed lesson time is grouped by the lesson’s completion date in your device’s local calendar. Skill practice activities have no recorded duration.</Text>
              <Text style={s.caption}>The CSV includes completed story lessons and skill practice for every reader, with first-attempt scores (word lessons count independent first tries and exclude paper notes), UTC completion times, and local completion dates. It contains results only.{Platform.OS !== 'web' ? ' On mobile, the share sheet receives the report as CSV text.' : ''}</Text>
              <Button secondary label={exporting ? 'Preparing progress…' : Platform.OS === 'web' ? 'Export all progress CSV' : 'Share all progress CSV'} icon="download" disabled={exporting || (data.sessions.length === 0 && (data.practices?.length ?? 0) === 0)} onPress={() => void exportProgress()} style={s.actionButton} />
              {exportError !== '' && <Text accessibilityLiveRegion="polite" style={s.noticeText}>{exportError}</Text>}
            </View>
            <View style={s.resetArea}>
              {!confirmClear ? <Button quiet label="Reset this device" icon="trash" onPress={() => setConfirmClear(true)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} /> : <View style={s.notice}><Text style={s.resetTitle}>Delete all local reading data?</Text><Text style={s.noticeText}>This removes every reader profile, completed lesson, skill practice result, saved word, favorite, bookmark, reading setting, story you added, downloaded story, and the grown-up PIN from this device. This cannot be undone.</Text><Button label="Delete data and reset this device" onPress={() => askPin && data.parentLock ? setCheckPin(true) : erase()} style={s.actionButton} /><Button quiet label="Keep everything" onPress={() => setConfirmClear(false)} /></View>}
            </View>
          </View>
          <View style={s.section}><AboutSprout/></View>
          <Text style={s.footer}>Sprout Reading · Version {APP_VERSION}{Platform.OS === 'web' ? ' · Browser' : ''}</Text>
        </ScrollView>
      </SafeAreaView>
      {checkPin && <ParentGate lock={data.parentLock} confirm={{ description: 'Enter it once more to delete all reading data from this device.', label: 'Delete all data', cancel: 'Keep everything' }} onCancel={() => setCheckPin(false)} onUnlock={erase}/>}
    </View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(11,30,24,.38)', justifyContent: 'flex-end', alignItems: 'flex-end' },
  sheet: { height: '100%', backgroundColor: C.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingLeft: 16, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 46, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: C.sand },
  lockLabel: { fontFamily: F.ui, fontSize: 15, lineHeight: 21, fontWeight: '800', color: C.greenDark },
  title: { fontFamily: F.display, fontSize: 30, lineHeight: 37, fontWeight: '400', color: C.ink },
  content: { paddingHorizontal: 26, paddingTop: 28, paddingBottom: 36, gap: 30 },
  firstSection: { gap: 21 },
  section: { paddingTop: 29, borderTopWidth: 1, borderColor: C.line, gap: 21 },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  sectionTitle: { fontFamily: F.display, fontSize: 23, lineHeight: 30, fontWeight: '400' },
  field: { gap: 10 },
  fieldLabel: { fontFamily: F.ui, fontSize: 15, lineHeight: 23, color: C.ink, fontWeight: '800' },
  caption: { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted },
  description: { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { minHeight: 52, minWidth: 0, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 15, paddingVertical: 13, borderRadius: 14, fontFamily: F.ui, fontSize: 16, color: C.ink },
  compactButton: { minWidth: 76, paddingHorizontal: 17 },
  actionButton: {},
  nextStep: { gap: 10, padding: 18, borderRadius: R.lg, backgroundColor: C.sunTint },
  planTitle: { fontFamily: F.display, fontSize: 21, lineHeight: 27, color: C.ink },
  suggestedStory: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 10 },
  suggestedTitle: { fontFamily: F.display, fontSize: 19, lineHeight: 25, color: C.ink },
  readingPreview: { padding: 20, borderRadius: R.md, borderWidth: 1.5, gap: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 },
  notice: { backgroundColor: C.coralTint, padding: 16, gap: 12, borderRadius: R.md },
  noticeText: { fontFamily: F.ui, fontSize: 15, lineHeight: 23, fontWeight: '700', color: C.coralInk },
  resetArea: { paddingTop: 5 },
  resetTitle: { fontFamily: F.display, fontSize: 21, lineHeight: 28, color: C.coralInk },
  footer: { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted, paddingTop: 7 },
});
