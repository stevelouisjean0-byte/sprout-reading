import React,{useState} from 'react';
import {Pressable,Text,View,StyleSheet,useWindowDimensions} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {Icon,StoryArt} from './Artwork';
import {C,F,Heading,styles} from './ui';
import type {Story,Session} from './types';
import {localDateKey} from './reading-engine';

export function TextLink({label,onPress,light=false}:{label:string;onPress:()=>void;light?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({pressed})=>({minHeight:44,justifyContent:'center',paddingVertical:8,paddingHorizontal:2,opacity:pressed?.6:1})}>
    <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:21,fontWeight:'600',color:light?C.white:C.green,textDecorationLine:'underline',textDecorationColor:light?'#FFFFFF66':'#A7B7AE',textDecorationStyle:'solid'}}>{label}</Text>
  </Pressable>;
}
export function SectionHeading({title,detail,action,onAction}:{title:string;detail?:string;action?:string;onAction?:()=>void}) {
  return <View style={[styles.between,{gap:16,alignItems:'flex-end'}]}>
    <View style={{flex:1,gap:6}}><Heading style={{fontSize:28,lineHeight:35}}>{title}</Heading>{detail&&<Text style={styles.small}>{detail}</Text>}</View>
    {action&&onAction&&<TextLink label={action} onPress={onAction}/>}
  </View>;
}

export function BookCard({story,width,onPress,completed,favorite,onFavorite}:{story:Story;width:number;onPress:()=>void;completed:boolean;favorite:boolean;onFavorite:()=>void}) {
  const height=Math.round(width*.86);
  return <View style={{width,gap:12}}>
    <View style={{height,borderRadius:12,overflow:'hidden',backgroundColor:story.themeColor,boxShadow:'0 5px 12px rgba(24,46,41,0.09)'}}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Read '+story.title+', '+story.level+', '+story.wordCount+' words'+(completed?', completed before':'')} onPress={onPress} style={({pressed})=>({opacity:pressed?.82:1})}>
        <StoryArt id={story.id} width={width} height={height}/>
        <View pointerEvents="none" style={{position:'absolute',left:0,top:0,bottom:0,width:4,backgroundColor:'#152D3026'}}/>
      </Pressable>
      {completed&&<View pointerEvents="none" accessible={false} style={{position:'absolute',left:10,top:10,width:26,height:26,backgroundColor:C.greenDark,borderRadius:13,alignItems:'center',justifyContent:'center'}}><Icon name="check" size={15} color={C.white}/></View>}
      <Pressable accessibilityRole="button" accessibilityLabel={(favorite?'Remove ':'Save ')+story.title+(favorite?' from favorites':' to favorites')} accessibilityState={{selected:favorite}} onPress={onFavorite}
        style={({pressed})=>({position:'absolute',right:7,bottom:7,width:44,height:44,borderRadius:22,backgroundColor:'#FFFFFFF2',alignItems:'center',justifyContent:'center',opacity:pressed?.7:1})}>
        <Icon name={favorite?'heart-filled':'heart'} color={favorite?C.coral:C.ink} size={19}/>
      </Pressable>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={'Read '+story.title} onPress={onPress} style={({pressed})=>({gap:6,opacity:pressed?.65:1})}>
      <Text style={{fontFamily:F.display,fontSize:width<190?19:22,lineHeight:width<190?25:29,color:C.ink,letterSpacing:-.3,minHeight:width<190?50:58}}>{story.title}</Text>
      <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:20,color:C.muted}}>{story.level} · {story.wordCount} words</Text>
    </Pressable>
  </View>;
}

export function FeaturedStory({story,width,resumePage,onRead,favorite,onFavorite}:{story:Story;width:number;resumePage?:number;onRead:()=>void;favorite:boolean;onFavorite:()=>void}) {
  const resuming=resumePage!==undefined;
  const height=width>600?480:width>450?430:340;
  const pad=width>600?34:18;
  const [measuredHeight,setMeasuredHeight]=useState(0);
  const [textTop,setTextTop]=useState(0);
  const artHeight=Math.max(height,measuredHeight);
  const textShadeStart=Math.max(.16,Math.min(.72,(textTop||height*.45)/artHeight));
  return <View onLayout={event=>setMeasuredHeight(event.nativeEvent.layout.height)} style={{width,minHeight:height,borderRadius:20,overflow:'hidden',backgroundColor:C.greenDark,boxShadow:'0 10px 28px rgba(24,46,41,0.12)'}}>
    <View style={StyleSheet.absoluteFill}><StoryArt id={story.id} width={width} height={artHeight}/></View>
    <Svg pointerEvents="none" width={width} height={artHeight} style={StyleSheet.absoluteFill} accessible={false}>
      <Defs><LinearGradient id="heroShade" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#10261E" stopOpacity=".22"/><Stop offset={Math.max(.02,textShadeStart-.13)} stopColor="#10261E" stopOpacity=".10"/>
        <Stop offset={textShadeStart} stopColor="#10261E" stopOpacity=".75"/><Stop offset="1" stopColor="#0C241B" stopOpacity=".97"/>
      </LinearGradient></Defs><Rect width={width} height={artHeight} fill="url(#heroShade)"/>
    </Svg>
    <View style={{minHeight:height,padding:pad,paddingTop:24,justifyContent:'space-between',gap:width>600?130:64}}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'#142B23C4',paddingHorizontal:12,paddingVertical:8,borderRadius:7}}>
        <Icon name={resuming?'flag':'book'} size={16} color="#F5E9CC"/>
        <Text style={{fontFamily:F.ui,fontSize:13,fontWeight:'600',letterSpacing:.7,color:'#FFFFFF'}}>{resuming?'CONTINUE READING':'YOUR NEXT STORY'}</Text>
      </View>
    </View>
    <View onLayout={event=>setTextTop(event.nativeEvent.layout.y)} style={{gap:12}}>
      <Text style={{fontFamily:F.ui,fontSize:13,fontWeight:'500',color:'#F2E8D2',letterSpacing:.5}}>{story.setting??story.category}</Text>
      <Heading style={{fontSize:width>600?43:31,lineHeight:width>600?49:37,color:C.white,letterSpacing:-.9,maxWidth:570}}>{story.title}</Heading>
      <Text numberOfLines={2} style={{fontFamily:F.ui,fontSize:16,lineHeight:24,color:'#E8EDE9',maxWidth:500}}>{resuming?'Page '+resumePage+' of '+story.paragraphs.length:story.subtitle}</Text>
      <View style={{flexDirection:'row',alignItems:'center',gap:12,marginTop:4}}>
        <Pressable accessibilityRole="button" accessibilityLabel={(resuming?'Continue ':'Read ')+story.title} onPress={onRead}
          style={({pressed})=>({flex:width<380?1:undefined,minHeight:50,paddingVertical:14,paddingHorizontal:width<380?18:24,borderRadius:10,flexDirection:'row',gap:9,alignItems:'center',justifyContent:'center',backgroundColor:'#FFFFFF',opacity:pressed?.83:1})}>
          <Icon name="book" color={C.greenDark} size={19}/><Text style={{fontFamily:F.ui,fontSize:16,fontWeight:'600',color:C.greenDark,flexShrink:1}}>{resuming?'Keep reading':'Read story'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={(favorite?'Remove ':'Save ')+story.title+(favorite?' from favorites':' to favorites')} accessibilityState={{selected:favorite}} onPress={onFavorite}
          style={({pressed})=>({width:50,height:50,borderRadius:25,borderWidth:1,borderColor:'#FFFFFF66',alignItems:'center',justifyContent:'center',opacity:pressed?.6:1})}>
          <Icon name={favorite?'heart-filled':'heart'} color={C.white} size={21}/>
        </Pressable>
        {width>=380&&<Text style={{fontFamily:F.ui,fontSize:13,lineHeight:20,color:'#E3EAE5',flex:1,textAlign:'right'}}>{story.wordCount}{'\n'}words</Text>}
      </View>
    </View>
    </View>
  </View>;
}

export function ProgressRing({fraction,value,label,size=84}:{fraction:number;value:string;label:string;size?:number}) {
  const r=(size-8)/2;const c=2*Math.PI*r;
  return <View accessible accessibilityLabel={value==='<1'?'Less than one minute':value+' '+label} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} accessible={false}>
      <Circle cx={size/2} cy={size/2} r={r} stroke={C.line} strokeWidth="4" fill="none"/>
      {fraction>0&&<Circle cx={size/2} cy={size/2} r={r} stroke={C.green} strokeWidth="4" fill="none" strokeDasharray={c+' '+c} strokeDashoffset={c*(1-Math.max(0,Math.min(1,fraction)))} strokeLinecap="round" transform={'rotate(-90 '+size/2+' '+size/2+')'}/>}
    </Svg>
    <Text style={{fontFamily:F.display,fontSize:value.length>3?18:26,lineHeight:30,color:C.ink}}>{value}</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,color:C.muted}}>{label}</Text>
  </View>;
}
export function ReadingWeek({days,sessions}:{days:Date[];sessions:Session[]}) {
  return <View style={{flexDirection:'row',justifyContent:'space-between',gap:5}}>
    {days.map((day,i)=>{
      const done=sessions.some(s=>localDateKey(new Date(s.completedAt))===localDateKey(day));
      return <View key={localDateKey(day)} accessible accessibilityLabel={day.toLocaleDateString()+', '+(done?'story completed':'no completed story')} style={{alignItems:'center',gap:8}}>
        <Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>{day.toLocaleDateString(undefined,{weekday:'short'}).slice(0,1)}</Text>
        <View style={{width:31,height:31,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:done?C.greenDark:'transparent',borderColor:i===6?C.green:C.line,borderWidth:done?0:1}}>
          {done?<Icon name="check" color={C.white} size={15}/>:<Text style={{fontFamily:F.ui,fontSize:13,color:i===6?C.ink:C.muted,fontWeight:i===6?'600':'400'}}>{day.getDate()}</Text>}
        </View>
      </View>;
    })}
  </View>;
}
export function ShelfTabs<T extends string>({items,value,onChange}:{items:{id:T;label:string}[];value:T;onChange:(id:T)=>void}) {
  const narrow=useWindowDimensions().width<500;
  return <View style={{flexDirection:'row',borderBottomWidth:1,borderColor:C.line,gap:narrow?8:24}}>
    {items.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{selected:value===item.id}} onPress={()=>onChange(item.id)}
      style={({pressed})=>({minHeight:48,flex:narrow?1:undefined,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderColor:value===item.id?C.greenDark:'transparent',paddingTop:8,paddingBottom:12,opacity:pressed?.6:1})}>
      <Text style={{fontFamily:F.ui,fontSize:15,color:value===item.id?C.ink:C.muted,fontWeight:value===item.id?'600':'400'}}>{item.label}</Text>
    </Pressable>)}
  </View>;
}
