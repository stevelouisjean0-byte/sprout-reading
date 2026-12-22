import React from 'react';
import { Text, View, Pressable, StyleSheet, ViewStyle, StyleProp, TextStyle, Platform } from 'react-native';
import { Icon } from './Artwork';

export const C = {
  ink: '#182E29', muted: '#4B6058', green: '#285C49', greenDark: '#173F35',
  mint: '#E8F0E9', paper: '#F6F7F5', line: '#DFE5DE', coral: '#934729',
  peach: '#F4E6DC', blue: '#EDF1F7', white: '#FFFFFF', gold: '#D8B76A',
};
export const F = {
  display: Platform.select({ios:'Georgia',android:'serif',default:'Georgia, "Times New Roman", serif'}),
  ui: Platform.select({ios:'System',android:'sans-serif',default:'-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'}),
};
export const styles = StyleSheet.create({
  row: {flexDirection:'row',alignItems:'center'},
  between: {flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  body: {fontFamily:F.ui,fontSize:16,lineHeight:25,color:C.muted},
  title: {fontFamily:F.display,fontSize:28,lineHeight:36,fontWeight:'400',color:C.ink,letterSpacing:-0.65},
  small: {fontFamily:F.ui,fontSize:14,lineHeight:22,color:C.muted},
  eyebrow: {fontFamily:F.ui,fontSize:13,fontWeight:'600',letterSpacing:1.5,color:C.green},
  card: {backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,padding:24},
});

export function Label({children,style}:{children:React.ReactNode;style?:StyleProp<TextStyle>}) {
  return <Text style={[styles.eyebrow,style]}>{children}</Text>;
}
export function Heading({children,style}:{children:React.ReactNode;style?:StyleProp<TextStyle>}) {
  return <Text accessibilityRole="header" style={[styles.title,style]}>{children}</Text>;
}
export function Body({children,style}:{children:React.ReactNode;style?:StyleProp<TextStyle>}) {
  return <Text style={[styles.body,style]}>{children}</Text>;
}
export function Button({label,onPress,icon,secondary=false,quiet=false,disabled=false,style,testID}:{label:string;onPress:()=>void;icon?:string;secondary?:boolean;quiet?:boolean;disabled?:boolean;style?:StyleProp<ViewStyle>;testID?:string}) {
  const fg=quiet||secondary?C.greenDark:C.white;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} onPress={onPress} disabled={disabled} style={({pressed})=>[{
    minHeight:50,paddingHorizontal:21,paddingVertical:13,borderRadius:12,
    flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,
    backgroundColor:quiet?'transparent':secondary?C.white:C.greenDark,
    borderWidth:quiet?0:1,borderColor:secondary?C.line:C.greenDark,
    opacity:disabled?.4:pressed?.78:1,
  },style]}>
    {icon&&<Icon name={icon} size={19} color={fg}/>}
    <Text style={{fontFamily:F.ui,fontSize:16,fontWeight:'600',color:fg,flexShrink:1,textAlign:'center'}}>{label}</Text>
  </Pressable>;
}
export function IconButton({name,label,onPress,style,disabled=false}:{name:string;label:string;onPress:()=>void;style?:StyleProp<ViewStyle>;disabled?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[{
    width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center',
    backgroundColor:C.white,borderWidth:1,borderColor:C.line,opacity:disabled?.4:pressed?.6:1,
  },style]}><Icon name={name} size={21} color={C.ink}/></Pressable>;
}
export function Chip({label,selected=false,onPress}:{label:string;selected?:boolean;onPress?:()=>void}) {
  return onPress?<Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected}} onPress={onPress} style={({pressed})=>({
    borderRadius:10,paddingHorizontal:16,paddingVertical:11,minHeight:44,
    borderWidth:1,borderColor:selected?C.greenDark:C.line,backgroundColor:selected?C.greenDark:C.white,opacity:pressed?.72:1,
  })}><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'600',color:selected?C.white:C.muted}}>{label}</Text></Pressable>
  :<View style={{borderRadius:6,paddingHorizontal:10,paddingVertical:5,backgroundColor:C.mint}}><Text style={{fontFamily:F.ui,fontSize:13,fontWeight:'500',color:C.green}}>{label}</Text></View>;
}
export function Stat({value,label,icon}:{value:string|number;label:string;icon:string}) {
  return <View style={{flex:1,minWidth:80,paddingVertical:18,paddingHorizontal:12,gap:9}}>
    <Icon name={icon} size={21} color={C.green}/>
    <Text style={{fontFamily:F.display,fontSize:36,lineHeight:42,color:C.ink,letterSpacing:-1}}>{value}</Text>
    <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,color:C.muted}}>{label}</Text>
  </View>;
}
export function Empty({title,text,children}:{title:string;text:string;children?:React.ReactNode}) {
  return <View style={{alignItems:'center',paddingVertical:40,paddingHorizontal:24,gap:14}}>
    <View style={{width:58,height:58,alignItems:'center',justifyContent:'center',backgroundColor:C.mint,borderRadius:29,marginBottom:3}}><Icon name="book" size={25} color={C.green}/></View>
    <Heading style={{fontSize:27,lineHeight:35,textAlign:'center'}}>{title}</Heading>
    <Body style={{maxWidth:430,textAlign:'center'}}>{text}</Body>{children}
  </View>;
}
