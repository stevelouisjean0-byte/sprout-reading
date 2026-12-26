import React,{useState} from 'react';
import { benchmarksOf, gradeOf, shortGrade } from './book-labels';
import {Pressable,View,StyleSheet} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {Icon,StoryArt,TrioHomeBanner} from './Artwork';
import {Button,C,F,R,LEVEL,Heading,Text,shadow,styles,wholeWords} from './ui';
import type {Level,Story,Session} from './types';
import {localDateKey} from './reading-engine';

export function TextLink({label,onPress,light=false,arrow=false}:{label:string;onPress:()=>void;light?:boolean;arrow?:boolean}) {
  const color=light?C.white:C.green;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({pressed})=>({minHeight:44,flexDirection:'row',alignItems:'center',gap:4,paddingVertical:8,paddingHorizontal:2,opacity:pressed?.6:1})}>
    <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:21,fontWeight:'700',color}}>{label}</Text>
    {arrow&&<Icon name="chevron-right" size={15} color={color} weight={2.6}/>}
  </Pressable>;
}
export function SectionHeading({title,detail,action,onAction}:{title:string;detail?:string;action?:string;onAction?:()=>void}) {
  return <View style={[styles.between,{gap:12,alignItems:'flex-end'}]}>
    <View style={{flex:1,gap:3}}><Heading style={{fontSize:24,lineHeight:31}}>{title}</Heading>{detail&&<Text style={styles.small}>{detail}</Text>}</View>
    {action&&onAction&&<TextLink arrow label={action} onPress={onAction}/>}
  </View>;
}
/** Reading group shown as a colored dot and its name. */
export function LevelMeta({story,light=false}:{story:Story;light?:boolean}) {
  return <View style={[styles.row,{gap:7}]}>
    <View style={{width:9,height:9,borderRadius:5,backgroundColor:LEVEL[story.level].dot,borderWidth:light?1:0,borderColor:'#FFFFFFAA'}}/>
    <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:19,color:light?'#EEF3EE':C.muted,flexShrink:1}}>{story.level} · {story.wordCount} words</Text>
  </View>;
}
/** For grown-ups: the grade a book reads at and the Florida standards it connects to. */
export function BookLabels({story,codes=true,light=false}:{story:Story;codes?:boolean;light?:boolean}) {
  const grade=gradeOf(story),standards=benchmarksOf(story);
  if(!grade)return null;
  return <View style={{gap:3}}>
    <View style={{alignSelf:'flex-start',paddingHorizontal:9,paddingVertical:3,borderRadius:R.pill,backgroundColor:light?C.white:C.mint}}><Text style={{fontFamily:F.ui,fontSize:14,lineHeight:19,fontWeight:'800',color:C.greenDark}}>{shortGrade(grade)}</Text></View>
    {codes&&<Text accessibilityLabel={'Florida standards '+standards.join(', ')} style={{fontFamily:F.ui,fontSize:12,lineHeight:17,color:light?'#EEF3EE':C.muted}}>{standards.join(' · ')}</Text>}
  </View>;
}

export function BookCard({story,width,onPress,completed,favorite,onFavorite,badge,waits}:{story:Story;width:number;onPress:()=>void;completed:boolean;favorite:boolean;onFavorite:()=>void;badge?:React.ReactNode;
  /** A grown-up can open this story with the family plan. */
  waits?:boolean}) {
  const height=Math.round(width*.86);
  const small=width<190;
  return <View style={{width,gap:10}}>
    <View style={{height,borderRadius:R.lg,backgroundColor:story.themeColor,boxShadow:shadow.card}}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Read '+story.title+', '+(gradeOf(story)?shortGrade(gradeOf(story)!)+', ':'')+story.level+', '+story.wordCount+' words'+(completed?', completed before':'')+(waits?', a grown-up can open this one':'')} onPress={onPress}
        style={({pressed})=>({height,borderRadius:R.lg,overflow:'hidden',opacity:pressed?.86:1,transform:[{scale:pressed?.98:1}]})}>
        <StoryArt id={story.id} width={width} height={height}/>
      </Pressable>
      {completed&&<View pointerEvents="none" accessible={false} style={{position:'absolute',left:9,top:9,flexDirection:'row',alignItems:'center',gap:5,paddingLeft:7,paddingRight:10,height:28,backgroundColor:C.green,borderRadius:14,borderWidth:2,borderColor:C.white}}>
        <Icon name="check" size={14} color={C.white} weight={3}/>{!small&&<Text style={{fontFamily:F.ui,fontSize:13,lineHeight:17,fontWeight:'800',color:C.white}}>Read</Text>}
      </View>}
      <Pressable accessibilityRole="button" accessibilityLabel={(favorite?'Remove ':'Save ')+story.title+(favorite?' from favorites':' to favorites')} accessibilityState={{selected:favorite}} onPress={onFavorite}
        style={({pressed})=>({position:'absolute',right:6,top:6,width:44,height:44,alignItems:'center',justifyContent:'center',transform:[{scale:pressed?.88:1}]})}>
        <View style={{width:36,height:36,borderRadius:18,backgroundColor:favorite?C.coral:'#FFFFFFF2',alignItems:'center',justifyContent:'center',boxShadow:'0 2px 6px rgba(20,30,24,0.18)'}}>
          <Icon name={favorite?'heart-filled':'heart'} color={favorite?C.white:C.ink} size={18} weight={2.3}/>
        </View>
      </Pressable>
      {badge}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={story.title+'. '+story.level+', '+story.wordCount+' words. '+(gradeOf(story)?shortGrade(gradeOf(story)!)+'. '+benchmarksOf(story).join(', ')+'. ':'')+'Read'} onPress={onPress} style={({pressed})=>({gap:5,paddingHorizontal:2,opacity:pressed?.65:1})}>
      <Text maxFontSizeMultiplier={wholeWords(story.title,width-4,small?17:19)} style={{fontFamily:F.display,fontSize:small?17:19,lineHeight:small?22:25,color:C.ink,minHeight:small?44:50}}>{story.title}</Text>
      <LevelMeta story={story}/>
      <BookLabels story={story}/>
    </Pressable>
  </View>;
}

export function FeaturedStory({story,width,resumePage,onRead,favorite,onFavorite}:{story:Story;width:number;resumePage?:number;onRead:()=>void;favorite:boolean;onFavorite:()=>void}) {
  const resuming=resumePage!==undefined;
  const wide=width>600;
  const height=wide?470:width>450?420:372;
  const pad=wide?30:18;
  const [measuredHeight,setMeasuredHeight]=useState(0);
  const [textTop,setTextTop]=useState(0);
  const artHeight=Math.max(height,measuredHeight);
  const textShadeStart=Math.max(.16,Math.min(.72,(textTop||height*.45)/artHeight));
  return <View onLayout={event=>setMeasuredHeight(event.nativeEvent.layout.height)} style={{width,minHeight:height,borderRadius:R.xl,overflow:'hidden',backgroundColor:C.forest,boxShadow:shadow.lift}}>
    <View style={StyleSheet.absoluteFill}><StoryArt id={story.id} width={width} height={artHeight}/></View>
    <Svg pointerEvents="none" width={width} height={artHeight} style={StyleSheet.absoluteFill} accessible={false}>
      <Defs><LinearGradient id="heroShade" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#0C2A1E" stopOpacity=".16"/><Stop offset={Math.max(.02,textShadeStart-.15)} stopColor="#0C2A1E" stopOpacity=".06"/>
        <Stop offset={textShadeStart} stopColor="#0C2A1E" stopOpacity=".74"/><Stop offset="1" stopColor="#08231A" stopOpacity=".97"/>
      </LinearGradient></Defs><Rect width={width} height={artHeight} fill="url(#heroShade)"/>
    </Svg>
    <View style={{minHeight:height,padding:pad,paddingTop:pad,justifyContent:'space-between',gap:wide?120:74}}>
      <View style={[styles.between,{gap:10}]}>
        <View style={{flexDirection:'row',alignItems:'center',flexShrink:1,gap:7,backgroundColor:C.sun,paddingLeft:10,paddingRight:13,paddingVertical:4,minHeight:32,borderRadius:16}}>
          <Icon name={resuming?'flag':'star'} size={15} color={C.sunInk} weight={2.6} fill={resuming?'none':C.sunInk}/>
          <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'800',color:C.sunInk,flexShrink:1}}>{resuming?'Keep going':'Recommended for you'}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={(favorite?'Remove ':'Save ')+story.title+(favorite?' from favorites':' to favorites')} accessibilityState={{selected:favorite}} onPress={onFavorite}
          style={({pressed})=>({width:44,height:44,borderRadius:22,backgroundColor:favorite?C.coral:'#FFFFFFF2',alignItems:'center',justifyContent:'center',transform:[{scale:pressed?.88:1}]})}>
          <Icon name={favorite?'heart-filled':'heart'} color={favorite?C.white:C.ink} size={20} weight={2.3}/>
        </Pressable>
      </View>
      <View onLayout={event=>setTextTop(event.nativeEvent.layout.y)} style={{gap:9}}>
        <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,fontWeight:'700',color:'#FFE9B0'}}>{story.setting??story.category}</Text>
        <Heading style={{fontSize:wide?40:30,lineHeight:wide?47:36,fontWeight:'600',color:C.white,maxWidth:570}}>{story.title}</Heading>
        <Text style={{fontFamily:F.ui,fontSize:16,lineHeight:23,color:'#EEF3EE',maxWidth:500}}>{resuming?'Page '+resumePage+' of '+story.paragraphs.length:story.subtitle}</Text>
        <View style={{flexDirection:'row',alignItems:'center',marginTop:8}}>
          <Pressable accessibilityRole="button" accessibilityLabel={(resuming?'Continue ':'Read ')+story.title+', '+story.level+', '+story.wordCount+' words. '+(resuming?'Keep reading':'Read story')} onPress={onRead}
            style={({pressed})=>({flex:wide?undefined:1,minHeight:54,paddingVertical:11,paddingHorizontal:wide?30:18,borderRadius:R.md,flexDirection:'row',gap:9,alignItems:'center',justifyContent:'center',backgroundColor:C.white,borderBottomWidth:4,borderBottomColor:C.mintDeep,transform:[{translateY:pressed?2:0}],opacity:pressed?.94:1})}>
            <Icon name="book" color={C.greenDark} size={20} weight={2.4}/><Text style={{fontFamily:F.display,fontSize:18,lineHeight:24,fontWeight:'600',color:C.greenDark,flexShrink:1}}>{resuming?'Keep reading':'Read story'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </View>;
}

/** The next book, beside a story the reader already has open. */
export function RecommendedBook({story,reason,onStart}:{story:Story;reason:string;onStart:()=>void}) {
  return <View style={[styles.card,{flexDirection:'row',gap:16,padding:14,alignItems:'center'}]}>
    <View style={{width:96,height:124,borderRadius:R.md,overflow:'hidden',backgroundColor:story.themeColor}}><StoryArt id={story.id} width={96} height={124}/></View>
    <View style={{flex:1,gap:5}}>
      <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'800',color:C.green}}>Recommended for you</Text>
      <Text accessibilityRole="header" style={{fontFamily:F.display,fontSize:21,lineHeight:26,fontWeight:'600',color:C.ink}}>{story.title}</Text>
      <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:21,color:C.muted}}>{reason}</Text>
      <Button small label="Start reading" accessibilityLabel={'Start reading '+story.title} onPress={onStart} style={{alignSelf:'flex-start',marginTop:4}}/>
    </View>
  </View>;
}

export function ProgressRing({fraction,value,label,size=84}:{fraction:number;value:string;label:string;size?:number}) {
  const stroke=Math.max(7,Math.round(size*.105));
  const r=(size-stroke)/2;const c=2*Math.PI*r;
  const done=fraction>=1;
  return <View accessible accessibilityLabel={value==='<1'?'Less than one minute':value+' '+label} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} accessible={false}>
      <Circle cx={size/2} cy={size/2} r={r} stroke={C.mint} strokeWidth={stroke} fill={done?C.mint:'none'}/>
      {fraction>0&&<Circle cx={size/2} cy={size/2} r={r} stroke={C.green} strokeWidth={stroke} fill="none" strokeDasharray={c+' '+c} strokeDashoffset={c*(1-Math.max(0,Math.min(1,fraction)))} strokeLinecap="round" transform={'rotate(-90 '+size/2+' '+size/2+')'}/>}
    </Svg>
    <Text style={{fontFamily:F.display,fontSize:value.length>3?17:size<80?22:26,lineHeight:size<80?25:29,fontWeight:'600',color:C.ink}}>{value}</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:16,fontWeight:'700',color:C.muted}}>{label}</Text>
  </View>;
}
export function ReadingWeek({days,sessions}:{days:Date[];sessions:Session[]}) {
  return <View style={{flexDirection:'row',justifyContent:'space-between',gap:4}}>
    {days.map((day,i)=>{
      const done=sessions.some(s=>localDateKey(new Date(s.completedAt))===localDateKey(day));
      const today=i===6;
      return <View key={localDateKey(day)} accessible accessibilityLabel={day.toLocaleDateString()+', '+(done?'story completed':'no completed story')} style={{alignItems:'center',gap:6}}>
        <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:17,fontWeight:today?'800':'600',color:today?C.green:C.muted}}>{day.toLocaleDateString(undefined,{weekday:'short'}).slice(0,1)}</Text>
        <View style={{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:done?C.green:today?C.white:C.sand,borderColor:C.green,borderWidth:today&&!done?2:0}}>
          {done?<Icon name="check" color={C.white} size={15} weight={3}/>:<Text style={{fontFamily:F.ui,fontSize:13,lineHeight:17,color:today?C.ink:C.muted,fontWeight:today?'800':'600'}}>{day.getDate()}</Text>}
        </View>
      </View>;
    })}
  </View>;
}
/** Home hero: Milo, Luna & Bibi on the path by the reading tree, with the day's greeting over a soft shade. */
export function HomeHero({name,line,dateLabel,width,compact}:{name:string;line:string;dateLabel:string;width:number;compact:boolean}) {
  const height=compact?216:288;
  return <View style={{width,minHeight:height,borderRadius:R.xl,overflow:'hidden',backgroundColor:C.forest,boxShadow:shadow.lift}}>
    <View style={StyleSheet.absoluteFill}><TrioHomeBanner/></View>
    <Svg pointerEvents="none" width={width} height="100%" style={StyleSheet.absoluteFill} accessible={false}>
      <Defs><LinearGradient id="homeShade" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#0C2A1E" stopOpacity="0"/><Stop offset=".46" stopColor="#0C2A1E" stopOpacity=".57"/>
        <Stop offset="1" stopColor="#08231A" stopOpacity=".84"/>
      </LinearGradient></Defs><Rect width={width} height="100%" fill="url(#homeShade)"/>
    </Svg>
    <View style={{flexGrow:1,justifyContent:'flex-end',padding:compact?16:22,paddingTop:compact?78:116,gap:3}}>
      <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'800',letterSpacing:1.1,color:'#FFE9B0'}}>{dateLabel.toUpperCase()}</Text>
      <Heading style={{fontSize:compact?30:38,lineHeight:compact?37:45,fontWeight:'600',color:C.white}}>Hello, {name}!</Heading>
      <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:22,color:'#EEF3EE',maxWidth:520}}>{line}</Text>
    </View>
  </View>;
}

const LANDS: Record<Level,{name:string;invite:string;bg:string;ink:string}> = {
  Starting:{name:'Storybook Meadow',invite:'First stories and big smiles.',bg:'#E3F4E8',ink:C.greenDark},
  Growing:{name:'Sunshine Hill',invite:'Longer tales and new words to find.',bg:C.sunTint,ink:C.sunInk},
  Stretching:{name:'Sunset Ridge',invite:'Brave chapters for growing readers.',bg:C.coralTint,ink:C.coralInk},
};
/** A reading level presented as a storybook land to explore, with one of its own story covers as the postcard. */
export function LevelLandCard({level,count,coverId,onPress}:{level:Level;count:number;coverId?:string;onPress:()=>void}) {
  const land=LANDS[level];
  return <Pressable accessibilityRole="button" accessibilityLabel={level+'. '+land.name+'. '+land.invite+' '+count+(count===1?' story':' stories')+'. Explore'} onPress={onPress}
    style={({pressed})=>({minHeight:118,borderRadius:R.lg,backgroundColor:land.bg,padding:12,flexDirection:'row',gap:13,alignItems:'center',boxShadow:shadow.card,opacity:pressed?.86:1,transform:[{scale:pressed?.99:1}]})}>
    {coverId&&<View style={{width:74,height:94,borderRadius:R.md,overflow:'hidden',backgroundColor:C.white}}><StoryArt id={coverId} width={74} height={94}/></View>}
    <View style={{flex:1,gap:4}}>
      <View style={[styles.row,{gap:6,flexWrap:'wrap'}]}>
        <View style={{width:9,height:9,borderRadius:5,backgroundColor:LEVEL[level].dot}}/>
        <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'800',letterSpacing:1,color:land.ink}}>{level.toUpperCase()}</Text>
      </View>
      <Text style={{fontFamily:F.display,fontSize:20,lineHeight:25,fontWeight:'600',color:C.ink}}>{land.name}</Text>
      <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,color:land.ink}}>{land.invite}</Text>
      <View style={[styles.row,{gap:4,marginTop:2}]}>
        <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,fontWeight:'800',color:land.ink}}>{count} {count===1?'story':'stories'}</Text>
        <Icon name="chevron-right" size={14} color={land.ink} weight={2.8}/>
      </View>
    </View>
  </Pressable>;
}

/** Segmented control: one choice at a time, shown as a raised white pill. */
export function ShelfTabs<T extends string>({items,value,onChange}:{items:{id:T;label:string}[];value:T;onChange:(id:T)=>void}) {
  return <View style={{flexDirection:'row',flexWrap:'wrap',padding:4,gap:4,borderRadius:R.md+2,backgroundColor:C.sand,alignSelf:'stretch',maxWidth:520}}>
    {items.map(item=>{
      const selected=value===item.id;
      return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{selected}} onPress={()=>onChange(item.id)}
        style={({pressed})=>({flexGrow:1,flexShrink:1,flexBasis:'auto',minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:6,borderRadius:R.sm+2,backgroundColor:selected?C.white:'transparent',boxShadow:selected?'0 1px 4px rgba(84,62,16,0.14)':undefined,opacity:pressed?.65:1})}>
        <Text numberOfLines={1} style={{fontFamily:F.ui,fontSize:15,lineHeight:21,color:selected?C.greenDark:C.muted,fontWeight:selected?'800':'700'}}>{item.label}</Text>
      </Pressable>;
    })}
  </View>;
}
