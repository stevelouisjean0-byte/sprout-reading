import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { letterArt } from './letter-art';

export function LetterPicture({word, size}: {word: string; size: number}) {
  return <View accessible accessibilityRole="image" accessibilityLabel={word}>
    <Svg width={size*120/112} height={size} viewBox="0 0 120 112" accessible={false}>
      <Circle cx={60} cy={56} r={54} fill="#FFFBEC"/>
      <Ellipse cx={60} cy={95} rx={29} ry={5} fill="#E9E4CB"/>
      {letterArt[word].map((part,i) =>
        <Path key={i} {...part} strokeLinecap="round" strokeLinejoin="round"/>)}
    </Svg>
  </View>;
}
