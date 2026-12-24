import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from './Artwork';
import { balance, type Stars } from './stars';
import { praise } from './coach';
import { C, F, Heading, R, Text } from './ui';

const named = (count: number) => count + (count === 1 ? ' star' : ' stars');

/** The balance on Today. It opens the list of where the stars came from. */
export function StarBalance({ stars, onPress }: { stars?: Stars; onPress: () => void }) {
  const count = balance(stars);
  return <Pressable accessibilityRole="button" accessibilityLabel={named(count) + '. See how you earned them'} onPress={onPress}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingLeft: 11, paddingRight: 15, borderRadius: R.pill, backgroundColor: C.sun, opacity: pressed ? .75 : 1 })}>
    <Icon name="star" size={20} color={C.sunInk} fill={C.sunInk}/>
    <Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 26, fontWeight: '600', color: C.sunInk }}>{count}</Text>
  </Pressable>;
}

/** Shown when something is finished. The star is for finishing, whatever the answers were. */
export function StarEarned({ stars }: { stars?: Stars }) {
  const count = balance(stars);
  return <View accessible accessibilityLabel={'You earned a star. You have ' + named(count)}
    style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingVertical: 10, paddingLeft: 13, paddingRight: 19, borderRadius: R.xl, backgroundColor: C.sun, borderBottomWidth: 4, borderBottomColor: C.sunDark }}>
    <Icon name="star" size={30} color={C.sunInk} fill={C.sunInk}/>
    <Text style={{ fontFamily: F.display, fontSize: 21, lineHeight: 28, fontWeight: '600', color: C.sunInk }}>{praise.star}</Text>
    <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 22, fontWeight: '800', color: C.sunInk }}>{named(count)}</Text>
  </View>;
}

export function StarCard({ stars }: { stars?: Stars }) {
  const count = balance(stars);
  const rows = [['book', 'Stories finished', stars?.stories ?? 0], ['check', 'Daily readings finished', stars?.sessions ?? 0], ['leaf', 'Words you know', stars?.words.length ?? 0]] as const;
  return <View style={{ borderRadius: R.lg, backgroundColor: C.sunTint, borderWidth: 1, borderColor: '#F4DC9C', padding: 20, gap: 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><Icon name="star" size={30} color={C.sunInk} fill={C.sunInk}/></View>
      <View style={{ flex: 1 }}><Heading style={{ fontSize: 26, lineHeight: 33, color: C.sunInk }}>{count ? named(count) : 'Your first star is waiting'}</Heading>
        <Text style={{ fontFamily: F.ui, fontSize: 16, lineHeight: 23, color: C.sunInk }}>{count ? 'Every star is yours to keep.' : 'Finish a story to earn it.'}</Text></View>
    </View>
    {rows.map(([icon, label, value]) => <View key={label} accessible accessibilityLabel={label + ', ' + named(value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36, borderTopWidth: 1, borderColor: '#F4DC9C', paddingTop: 10 }}>
      <Icon name={icon} size={19} color={C.sunInk} weight={2.4}/>
      <Text style={{ flex: 1, fontFamily: F.ui, fontSize: 16, lineHeight: 23, fontWeight: '700', color: C.sunInk }}>{label}</Text>
      <Text style={{ fontFamily: F.display, fontSize: 21, lineHeight: 27, fontWeight: '600', color: C.sunInk }}>{value}</Text>
    </View>)}
    <Text style={{ fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: C.sunInk }}>Each one adds a star. Stars inside the practice games stay in the games.</Text>
  </View>;
}
