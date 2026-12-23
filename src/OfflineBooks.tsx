import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Icon } from './Artwork';
import { hasFiles, sizeLabel } from './offline-books';
import type { Story } from './types';
import type { OfflineBooks } from './useOfflineBooks';
import { Button, C, F, Heading, R, Text } from './ui';

/** The mark on a cover. A downloaded story shows a check and cannot be removed by a stray tap. */
export function OfflineBadge({ story, offline }: { story: Story; offline: OfflineBooks }) {
  if (offline.included || !offline.available || !hasFiles(story)) return null;
  const state = offline.state(story.id);
  const face = (icon: React.ReactNode, saved = false) => <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: saved ? C.greenDark : '#FFFFFFF2', borderWidth: saved ? 2 : 0, borderColor: C.white, boxShadow: '0 2px 6px rgba(20,30,24,0.18)' }}>{icon}</View>;
  const spot = { position: 'absolute', right: 6, bottom: 6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } as const;
  if (state === 'saved') return <View pointerEvents="none" accessible accessibilityRole="image" accessibilityLabel={story.title + ' is ready without internet'} style={spot}>{face(<Icon name="saved" size={19} color={C.white} weight={2.4}/>, true)}</View>;
  if (state === 'saving') return <View accessible accessibilityRole="progressbar" accessibilityLabel={'Downloading ' + story.title} style={spot}>{face(<ActivityIndicator size="small" color={C.green}/>)}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={'Download ' + story.title} disabled={!offline.online} accessibilityState={{ disabled: !offline.online }} onPress={() => offline.save(story)}
    style={({ pressed }) => [spot, { opacity: !offline.online ? .55 : 1, transform: [{ scale: pressed ? .88 : 1 }] }]}>{face(<Icon name="download" size={18} color={C.ink} weight={2.3}/>)}</Pressable>;
}

/** Shown in the library while there is no connection, or when a download needs attention. */
export function OfflineNotice({ offline }: { offline: OfflineBooks }) {
  const text = !offline.online ? (offline.books.length ? 'You are offline. Downloaded stories have their pictures and sound. You can still read the words in the others.' : 'You are offline. You can still read the words in every story. Pictures and sound may be missing.') : offline.problem;
  if (!text || offline.included) return null;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: R.md, backgroundColor: C.skyTint }}>
    <Icon name="download" size={19} color={C.skyInk}/><Text accessibilityLiveRegion="polite" style={{ flex: 1, fontFamily: F.ui, fontSize: 15, lineHeight: 22, fontWeight: '700', color: C.skyInk }}>{text}</Text>
  </View>;
}

const caption = { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted } as const;
const description = { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted } as const;

/** The list a grown-up manages. */
export function OfflineManager({ stories, offline }: { stories: Story[]; offline: OfflineBooks }) {
  const total = offline.books.reduce((sum, book) => sum + book.bytes, 0);
  const library = stories.filter(hasFiles).length;
  return <>
    <View style={{ gap: 6 }}>
      <Heading style={{ fontFamily: F.display, fontSize: 23, lineHeight: 30, fontWeight: '400' }}>Stories without internet</Heading>
      <Text style={caption}>{offline.included ? `All ${library} stories are ready on this device.` : offline.books.length ? `${offline.books.length} ${offline.books.length === 1 ? 'story' : 'stories'} downloaded · ${sizeLabel(total)}` : 'No downloads yet.'}</Text>
    </View>
    <Text style={description}>{offline.included ? 'Every story, picture and recording is inside the app, so there is nothing to download or remove.'
      : offline.available ? 'Tap the arrow on a cover in the Library to keep its picture, narration and questions in this browser. Sprout will then open here without internet. Progress still stays on this device.'
      : 'This browser cannot keep stories. Private windows and some school settings block it. Reading online works as usual.'}</Text>
    {!!offline.problem && <Text accessibilityLiveRegion="polite" style={{ ...description, color: C.coralInk }}>{offline.problem}</Text>}
    {offline.books.length > 0 && <View>
      {offline.books.map(book => {
        const title = stories.find(story => story.id === book.id)?.title ?? 'A story';
        return <View key={book.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line }}>
          <View style={{ flex: 1, gap: 1 }}><Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '800', color: C.ink }}>{title}</Text><Text style={caption}>{sizeLabel(book.bytes)}</Text></View>
          <Button quiet small label="Remove" accessibilityLabel={'Remove ' + title + ' download'} onPress={() => offline.remove(book.id)}/>
        </View>;
      })}
    </View>}
    {offline.books.length > 1 && <Button secondary label="Remove all downloads" icon="trash" onPress={() => void offline.removeAll()}/>}
  </>;
}
