import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { validCustomStory } from './data-schema';
import type { Level, Story } from './types';
import { Button, C, Chip, F, IconButton } from './ui';

type QuestionDraft = { question: string; correct: string; alternatives: [string, string]; evidence: string };
type StoryDraft = { title: string; subtitle: string; level: Level; passage: string; questions: QuestionDraft[] };
type Props = { onSave: (story: Story) => void; onClose: () => void };
const emptyQuestion = (): QuestionDraft => ({ question: '', correct: '', alternatives: ['', ''], evidence: '' });
const countWords = (text: string) => text.trim().split(/\s+/u).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Preserve source text within pages; introduce page breaks at sentence ends when possible. */
export function customStoryParagraphs(passage: string): string[] {
  return passage.replace(/\r\n?/g, '\n').trim().split(/\n[\t ]*\n+/u).filter(p => p.trim()).flatMap(paragraph => {
    const text = paragraph.trim();
    const tokens = [...text.matchAll(/\S+/gu)];
    const pages: string[] = [];
    for (let start = 0; start < tokens.length;) {
      let end = Math.min(start + 80, tokens.length);
      if (end < tokens.length) {
        for (let i = end - 1; i >= start; i -= 1) {
          if (/[.!?]["'”’)\]]*$/u.test(tokens[i][0])) { end = i + 1; break; }
        }
      }
      pages.push(text.slice(tokens[start].index, end < tokens.length ? tokens[end].index : text.length).trim());
      start = end;
    }
    return pages;
  });
}

/** Questions and feedback come entirely from the grown-up, with no generated answers. */
export function buildCustomStory(draft: StoryDraft): Story {
  const title = draft.title.trim();
  const passage = draft.passage.replace(/\r\n?/g, '\n').trim();
  const wordCount = countWords(passage);
  if (!title || title.length > 80) throw new Error('Add a story title with 1 to 80 characters.');
  if (draft.subtitle.trim().length > 160) throw new Error('Keep the short description to 160 characters or fewer.');
  if (!['Starting', 'Growing', 'Stretching'].includes(draft.level)) throw new Error('Choose a reading group for this story.');
  if (draft.passage.length > 5_000) throw new Error('Shorten the passage to 5,000 characters or fewer.');
  if (wordCount < 40 || wordCount > 500) throw new Error(`Your passage has ${wordCount} words. Please use 40 to 500 words.`);
  if (draft.questions.length !== 3) throw new Error('Add all three story questions before saving.');
  const questions = draft.questions.map((draftQuestion, i) => {
    const question = draftQuestion.question.trim();
    const correct = draftQuestion.correct.trim();
    const alternatives = draftQuestion.alternatives.map(answer => answer.trim());
    const evidenceInput = draftQuestion.evidence.replace(/\r\n?/g, '\n').trim();
    const prefix = `Question ${i + 1}: `;
    if (!question || question.length > 180) throw new Error(`${prefix}write a question with up to 180 characters.`);
    if (alternatives.length !== 2 || [correct, ...alternatives].some(answer => !answer || answer.length > 120)) {
      throw new Error(`${prefix}add a correct answer and two other choices, each with up to 120 characters.`);
    }
    if (new Set([correct, ...alternatives].map(answer => answer.toLocaleLowerCase('en-US').replace(/\s+/g, ' '))).size !== 3) {
      throw new Error(`${prefix}make all three answer choices different.`);
    }
    if (!evidenceInput || evidenceInput.length > 300) throw new Error(`${prefix}copy a supporting phrase or sentence from the passage, up to 300 characters.`);
    const evidence = passage.match(new RegExp(escaped(evidenceInput), 'iu'))?.[0];
    if (!evidence) throw new Error(`${prefix}the evidence must appear in the passage. Copy a short phrase or sentence exactly; capital letters may differ.`);
    const correctIndex = i % 3;
    const options = [...alternatives];
    options.splice(correctIndex, 0, correct);
    return { question, options, correctIndex, evidence, explanation: 'Look back at this part of the story.' };
  });
  const story = {
    id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
    title, subtitle: draft.subtitle.trim() || 'A story chosen by your grown-up.', level: draft.level,
    category: 'Your collection', themeColor: '#DCEEE6', paragraphs: customStoryParagraphs(passage),
    vocabulary: [], questions, wordCount, readingMinutes: Math.ceil(wordCount / 60),
  };
  if (story.paragraphs.length > 100) throw new Error('This story has more than 100 pages. Remove some blank lines to join short paragraphs.');
  if (!validCustomStory(story)) throw new Error('Check for line breaks in the title or description and special control characters in pasted text.');
  return story;
}

export function CustomStoryEditor({ onSave, onClose }: Props) {
  const { width } = useWindowDimensions();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [level, setLevel] = useState<Level>('Starting');
  const [passage, setPassage] = useState('');
  const [questions, setQuestions] = useState<QuestionDraft[]>(() => Array.from({ length: 3 }, emptyQuestion));
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const wordCount = countWords(passage);
  const updateQuestion = (index: number, patch: Partial<QuestionDraft>) => {
    setQuestions(current => current.map((question, i) => i === index ? { ...question, ...patch } : question));
    setError('');
  };
  const save = () => {
    if (savingRef.current) return;
    try {
      const story = buildCustomStory({ title, subtitle, level, passage, questions });
      savingRef.current = true; setSaving(true); setError('');
      onSave(story); onClose();
    } catch (failure) {
      savingRef.current = false; setSaving(false);
      setError(failure instanceof Error ? failure.message : 'This story could not be added. Please check the fields and try again.');
      scroll.current?.scrollTo({ y: 0, animated: true });
    }
  };
  const closeEditor = () => {
    const edited = title || subtitle || passage || questions.some(q => q.correct || q.question || q.evidence || q.alternatives.some(Boolean));
    if (edited) setDiscard(true);
    else onClose();
  };
  const wide = width >= 700;
  return <Modal visible animationType="slide" onRequestClose={discard ? () => setDiscard(false) : closeEditor}>
    <SafeAreaView edges={['top', 'bottom']} style={e.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={e.header}>
          <View style={e.headerInner}><View style={{ flex: 1, gap: 7 }}><Text style={e.overline}>Your collection</Text><Text style={e.title}>Add your own story</Text></View><IconButton name="close" label="Close story editor" onPress={closeEditor} style={e.close}/></View>
        </View>
        {discard && <View style={{ padding: 18, gap: 10, backgroundColor: C.paper }}>
          <Text accessibilityRole="alert" style={e.description}>Discard this story and its questions? Your draft has not been saved.</Text>
          <Button label="Keep editing" onPress={() => setDiscard(false)}/>
          <Button secondary label="Discard draft" onPress={onClose}/>
        </View>}
        <ScrollView style={discard ? { display: 'none' } : undefined} ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: width < 430 ? 22 : 32, paddingTop: 30, paddingBottom: 44 }}>
          <View style={e.content}>
            <Text style={e.description}>Choose text you wrote or have permission to use. Add three questions to help your reader think about the story.</Text>
            {error !== '' && <View style={e.notice}><Text accessibilityLiveRegion="polite" style={e.noticeText}>{error}</Text></View>}

            <View style={e.section}>
              <View style={e.sectionHeading}><Text style={e.sectionNumber}>01</Text><Text style={e.sectionTitle}>Story details</Text></View>
              <View style={e.field}><Text style={e.label}>Story title</Text><TextInput accessibilityLabel="Custom story title" value={title} onChangeText={setTitle} maxLength={80} placeholder="Give your story a name" placeholderTextColor={C.muted} style={e.input}/></View>
              <View style={e.field}><Text style={e.label}>Short description <Text style={e.optional}>(optional)</Text></Text><TextInput accessibilityLabel="Custom story description, optional" value={subtitle} onChangeText={setSubtitle} maxLength={160} placeholder="A story chosen by your grown-up." placeholderTextColor={C.muted} style={e.input}/></View>
              <View style={e.field}><Text style={e.label}>Practice group</Text><View style={e.chips}>{(['Starting', 'Growing', 'Stretching'] as Level[]).map(value => <Chip key={value} label={value} selected={level === value} onPress={() => setLevel(value)}/>)}</View><Text style={e.caption}>Choose the group that feels comfortable for your reader.</Text></View>
            </View>

            <View style={e.section}>
              <View style={e.sectionHeading}><Text style={e.sectionNumber}>02</Text><Text style={e.sectionTitle}>Reading passage</Text></View>
              <View style={e.field}>
                <View style={e.passageLabel}><Text style={e.label}>Your passage</Text><Text style={[e.caption, { color: wordCount > 500 ? '#86472D' : C.muted }]}>{wordCount} / 500 words</Text></View>
                <TextInput accessibilityLabel="Paste your reading passage, 40 to 500 words" value={passage} onChangeText={setPassage} multiline maxLength={5_000} placeholder="Paste 40–500 words here. Leave a blank line between paragraphs." placeholderTextColor={C.muted} style={[e.input, e.passage]}/>
                <Text style={e.caption}>{passage.length} of 5,000 characters · Long paragraphs become shorter reading pages. The story’s words stay the same.</Text>
              </View>
            </View>

            <View style={e.section}>
              <View style={e.sectionHeading}><Text style={e.sectionNumber}>03</Text><Text style={e.sectionTitle}>Comprehension questions</Text></View>
              <Text style={e.description}>For each question, add a correct answer, two other choices, and words from the passage that support the answer.</Text>
              {questions.map((question, index) => <View key={index} style={e.question}>
                <Text style={e.questionTitle}>Question {index + 1} <Text style={e.questionCount}>of 3</Text></Text>
                <View style={e.field}><Text style={e.label}>Ask about the story</Text><TextInput accessibilityLabel={'Question ' + (index + 1)} value={question.question} onChangeText={value => updateQuestion(index, { question: value })} multiline maxLength={180} placeholder="What would you like your reader to understand?" placeholderTextColor={C.muted} style={[e.input, { minHeight: 86, textAlignVertical: 'top' }]}/></View>
                <View style={e.field}><Text style={e.label}>Correct answer</Text><TextInput accessibilityLabel={'Correct answer for question ' + (index + 1)} value={question.correct} onChangeText={value => updateQuestion(index, { correct: value })} maxLength={120} style={e.input}/></View>
                <View style={{ flexDirection: wide ? 'row' : 'column', gap: 17 }}>
                  {question.alternatives.map((answer, choice) => <View key={choice} style={[e.field, { flex: wide ? 1 : undefined }]}><Text style={e.label}>Other choice {choice + 1}</Text><TextInput accessibilityLabel={'Other choice ' + (choice + 1) + ' for question ' + (index + 1)} value={answer} onChangeText={value => { const alternatives: [string, string] = [...question.alternatives]; alternatives[choice] = value; updateQuestion(index, { alternatives }); }} maxLength={120} style={e.input}/></View>)}
                </View>
                <View style={e.field}><Text style={e.label}>Evidence from the passage</Text><TextInput accessibilityLabel={'Supporting passage quote for question ' + (index + 1)} value={question.evidence} onChangeText={value => updateQuestion(index, { evidence: value })} multiline maxLength={300} placeholder="Copy the phrase or sentence that supports your correct answer." placeholderTextColor={C.muted} style={[e.input, e.evidence]}/></View>
              </View>)}
            </View>

            <View style={e.footer}>
              <Text style={e.caption}>This story and your questions will be saved in Your collection on this device.</Text>
              <View style={{ flexDirection: wide ? 'row' : 'column', gap: 10 }}>
                <Button label={saving ? 'Adding story…' : 'Add story to my library'} icon="book" disabled={saving} onPress={save} style={{ flex: wide ? 1 : undefined, borderRadius: 9 }}/>
                <Button quiet label="Cancel" disabled={saving} onPress={closeEditor} style={{ borderRadius: 9 }}/>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}
const e = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.white },
  header: { borderBottomWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 22, paddingVertical: 22 },
  headerInner: { width: '100%', maxWidth: 760, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 18 },
  overline: { fontFamily: F.ui, fontSize: 14, lineHeight: 21, fontWeight: '500', color: C.muted },
  title: { fontFamily: F.display, fontSize: 34, lineHeight: 41, fontWeight: '400', letterSpacing: -0.7, color: C.ink },
  close: { width: 44, height: 44, borderWidth: 0, borderRadius: 8, backgroundColor: 'transparent' },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', gap: 35 },
  section: { gap: 21 },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', gap: 14, paddingBottom: 15, borderBottomWidth: 1, borderColor: C.line },
  sectionNumber: { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted, fontWeight: '500' },
  sectionTitle: { flex: 1, fontFamily: F.display, fontSize: 27, lineHeight: 34, fontWeight: '400', letterSpacing: -0.45, color: C.ink },
  description: { fontFamily: F.ui, fontSize: 16, lineHeight: 26, color: C.muted },
  field: { gap: 9 },
  label: { fontFamily: F.ui, fontSize: 15, lineHeight: 23, fontWeight: '600', color: C.ink },
  optional: { fontWeight: '400', color: C.muted },
  caption: { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted },
  input: { minHeight: 51, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 15, paddingVertical: 13, fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  passageLabel: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  passage: { minHeight: 260, padding: 21, textAlignVertical: 'top', backgroundColor: C.paper, fontFamily: F.display, fontSize: 20, lineHeight: 32 },
  question: { gap: 18, paddingTop: 25, paddingBottom: 10, borderTopWidth: 1, borderColor: C.line },
  questionTitle: { fontFamily: F.display, fontSize: 25, lineHeight: 32, fontWeight: '400', letterSpacing: -0.3, color: C.ink },
  questionCount: { fontFamily: F.ui, fontSize: 14, fontWeight: '400', color: C.muted, letterSpacing: 0 },
  evidence: { minHeight: 104, textAlignVertical: 'top', backgroundColor: C.paper },
  notice: { backgroundColor: C.peach, borderLeftWidth: 3, borderLeftColor: '#B9734D', padding: 16, borderRadius: 6 },
  noticeText: { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: '#86472D' },
  footer: { paddingTop: 26, borderTopWidth: 1, borderColor: C.line, gap: 18 },
});
