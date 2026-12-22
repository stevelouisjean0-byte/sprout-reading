import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Platform,Pressable,ScrollView,Text,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {formatMinutes as minutesLabel,readingTime} from './src/reading-flow';
import {storyCatalog} from './src/catalog';
import {Level,Session,Story,Vocabulary,ReadingComfort} from './src/types';
import {useAppData} from './src/useAppData';
import {computeStreak,localDateKey,normalize,storyMatches} from './src/reading-engine';
import {Icon,SproutLogo,StoryArt} from './src/Artwork';
import {Body,Button,C,F,Chip,Empty,Heading,IconButton,Label,Stat,styles} from './src/ui';
import {BookCard,FeaturedStory,ProgressRing,ReadingWeek,SectionHeading,ShelfTabs,TextLink} from './src/Premium';
import {ReaderScreen} from './src/ReaderScreen';
import {ParentPanel} from './src/ParentPanel';
import {WordSheet} from './src/WordSheet';
import {ParentGate} from './src/ParentGate';
import {PracticeScreen} from './src/PracticeScreen';
import {CustomStoryEditor} from './src/CustomStoryEditor';
import {buildLearningPlan,getWeeklySummary} from './src/learning-plan';
import {practiceActivities,type PracticeActivity,type PracticeResult as ActivityResult} from './src/phonics-content';

type Tab='home'|'library'|'practice'|'words'|'progress';
const tabs:{id:Tab;label:string;icon:string}[]=[
  {id:'home',label:'Today',icon:'home'},{id:'library',label:'Library',icon:'book'},
  {id:'practice',label:'Practice',icon:'play'},{id:'progress',label:'Progress',icon:'chart'},
];
const collections=[
  {title:'Stories from Africa',detail:'Big ideas. Everyday adventures.',region:'Africa',cover:'a-home-for-pip'},
  {title:'Across the Caribbean',detail:'New voices. Familiar feelings.',region:'Caribbean',cover:'the-neighborhood-radio'},
  {title:'Discover Asia',detail:'A little curiosity goes a long way.',region:'Asia',cover:'the-invention-club'},
];
function lastSevenDays(){return Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-6+i);return d;});}
function titleFor(tab:Tab){return tab==='words'?'Saved words':tabs.find(t=>t.id===tab)?.label??'Today';}

function AppContent(){
  const {width}=useWindowDimensions();
  const desktop=width>=1100;const compact=width<600;
  const {data,setData,ready,saveError,resetData}=useAppData();
  const [tab,setTab]=useState<Tab>('home');
  const [parentOpen,setParentOpen]=useState(false);
  const [parentGateOpen,setParentGateOpen]=useState(false);
  const [customEditorOpen,setCustomEditorOpen]=useState(false);
  const [initialActivity,setInitialActivity]=useState<PracticeActivity|undefined>();
  const [practiceActive,setPracticeActive]=useState(false);
  const [shelf,setShelf]=useState<'All'|'Unread'|'Favorites'>('All');
  const [genre,setGenre]=useState<'All'|'Fiction'|'Nonfiction'>('All');
  const [region,setRegion]=useState('Everywhere');
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [planOpen,setPlanOpen]=useState(false);
  const [libraryPage,setLibraryPage]=useState(0);
  const [storyId,setStoryId]=useState<string|null>(null);
  const [storyReaderId,setStoryReaderId]=useState<string|null>(null);
  const [readerReturnTab,setReaderReturnTab]=useState<Tab>('home');
  const [measuredWidth,setMeasuredWidth]=useState(0);
  const [filter,setFilter]=useState<'All'|Level>('All');
  const [search,setSearch]=useState('');
  const [wordFilter,setWordFilter]=useState<'All'|'Learning'|'Known'>('All');
  const [wordModal,setWordModal]=useState<{word:Vocabulary;story:Story;curated:boolean}|null>(null);
  const stories=useMemo(()=>[...storyCatalog,...(data.customStories??[])],[data.customStories]);
  const reader=data.readers.find(r=>r.id===data.activeReaderId)??data.readers[0];
  const sessions=data.sessions.filter(s=>s.readerId===reader.id);
  const savedWords=data.words.filter(w=>w.readerId===reader.id).sort((a,b)=>a.word.localeCompare(b.word));
  const completed=new Set(sessions.map(s=>s.storyId));
  const practices=(data.practices??[]).filter(p=>p.readerId===reader.id);
  const settings={...data.settings,...reader.comfort,textSize:reader.comfort?.textSize??data.settings.textSize,speechRate:reader.comfort?.speechRate??data.settings.speechRate};
  const favorites=new Set((data.favorites??[]).filter(f=>f.readerId===reader.id).map(f=>f.storyId));
  const plan=buildLearningPlan(stories,reader.level,sessions,practices);
  const weekly=getWeeklySummary(sessions,savedWords.length);
  const recommended=stories.find(s=>s.id===plan.storyId)??stories[0];
  const bookmark=data.bookmarks.find(b=>b.readerId===reader.id);
  const continueStory=stories.find(s=>s.id===bookmark?.storyId)??recommended;
  const hasBookmark=!!bookmark&&continueStory.id===bookmark.storyId;
  const days=lastSevenDays();const today=localDateKey();
  const todaySeconds=sessions.filter(s=>localDateKey(new Date(s.completedAt))===today).reduce((n,s)=>n+s.seconds,0);
  const totalSeconds=sessions.reduce((n,s)=>n+s.seconds,0);
  const streak=computeStreak(sessions);
  const totalCorrect=sessions.reduce((n,s)=>n+s.correct,0);const totalQuestions=sessions.reduce((n,s)=>n+s.total,0);
  const horizontalPadding=compact?16:desktop?42:32;
  const contentWidth=measuredWidth||Math.min(1240,width-(desktop?224:0)-horizontalPadding*2);
  const gap=compact?14:24;
  const columns=contentWidth>=1000?4:contentWidth>=650?3:2;
  const bookWidth=(contentWidth-(columns-1)*gap)/columns;
  const homeColumns=contentWidth>=950?4:contentWidth>=650?3:2;
  const homeBookWidth=(contentWidth-(homeColumns-1)*gap)/homeColumns;
  const homeStories=stories.filter(s=>s.level===reader.level&&s.id!==continueStory.id)
    .sort((a,b)=>Number(completed.has(a.id))-Number(completed.has(b.id))).slice(0,homeColumns);
  const splitHero=contentWidth>=850;
  const heroWidth=splitHero?contentWidth-310-28:contentWidth;
  const wordWidth=contentWidth>=750?(contentWidth-24)/2:contentWidth;
  const story=storyReaderId===reader.id?stories.find(s=>s.id===storyId):undefined;
  const immersive=tab==='practice'&&practiceActive;
  useEffect(()=>{setStoryId(null);setStoryReaderId(null);setPlanOpen(false);setInitialActivity(undefined);setPracticeActive(false);setWordFilter('All');setFiltersOpen(false);setWordModal(null);resetLibrary();},[reader.id]);
  const handlePracticeActivityChange=useCallback((active:boolean)=>{setPracticeActive(active);if(!active)setInitialActivity(undefined);},[]);
  useEffect(()=>{
    if(Platform.OS!=='web'||typeof document==='undefined')return;
    const sheet=document.createElement('style');
    sheet.textContent='[role="button"]:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #9A7734!important;outline-offset:4px}::selection{background:#D8E6D6;color:#182E29}body{background:#F6F7F5}';
    document.head.appendChild(sheet);return()=>sheet.remove();
  },[]);
  const startStory=(id:string)=>{setReaderReturnTab(tab);setStoryReaderId(reader.id);setStoryId(id);};
  const saveWord=()=>{if(!wordModal||!wordModal.curated)return;const w=wordModal;setData(d=>{
    if(d.words.some(x=>x.readerId===reader.id&&normalize(x.word)===normalize(w.word.word)))return d;
    return {...d,words:[...d.words,{...w.word,readerId:reader.id,storyId:w.story.id,mastered:false}].slice(-5000)};
  });};
  const onFinish=(session:Session)=>setData(d=>({...d,sessions:[session,...d.sessions].slice(0,5000),bookmarks:d.bookmarks.filter(b=>!(b.readerId===session.readerId&&b.storyId===session.storyId))}));
  const saveBookmark=(page:number,seconds:number,sentence:number)=>setData(d=>({...d,bookmarks:[...d.bookmarks.filter(b=>b.readerId!==reader.id),{readerId:reader.id,storyId:storyId!,page,seconds,sentence}]}));
  const visibleStories=stories.filter(s=>(filter==='All'||s.level===filter)&&(shelf==='All'||(shelf==='Unread'?!completed.has(s.id):favorites.has(s.id)))&&(genre==='All'||s.genre===genre)&&(region==='Everywhere'||s.region===region)&&storyMatches(s,search));
  const filtering=!!search.trim()||filter!=='All'||region!=='Everywhere'||genre!=='All';
  const pageCount=Math.max(1,Math.ceil(visibleStories.length/12));
  const safePage=Math.min(libraryPage,pageCount-1);
  const pageStories=visibleStories.slice(safePage*12,safePage*12+12);
  useEffect(()=>setLibraryPage(0),[filter,search,genre,region,shelf,reader.id]);
  const navigate=(id:Tab)=>{setInitialActivity(undefined);setPracticeActive(false);setTab(id);};
  const openParent=()=>setParentGateOpen(true);
  const openPractice=(activity?:PracticeActivity)=>{setInitialActivity(activity);setPracticeActive(!!activity);setTab('practice');};
  const updateComfort=(patch:ReadingComfort)=>setData(d=>({...d,readers:d.readers.map(r=>r.id===reader.id?{...r,comfort:{...r.comfort,...patch}}:r)}));
  const toggleFavorite=(id:string)=>setData(d=>{const list=d.favorites??[];return {...d,favorites:list.some(f=>f.readerId===reader.id&&f.storyId===id)?list.filter(f=>!(f.readerId===reader.id&&f.storyId===id)):[...list,{readerId:reader.id,storyId:id}].slice(-1000)};});
  const savePractice=(result:ActivityResult)=>setData(d=>({...d,practices:[{...result,id:'practice-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),readerId:reader.id},...(d.practices??[])].slice(0,5000)}));
  const renderBook=(s:Story,w:number)=><BookCard key={s.id} story={s} width={w} completed={completed.has(s.id)} favorite={favorites.has(s.id)} onFavorite={()=>toggleFavorite(s.id)} onPress={()=>startStory(s.id)}/>;
  const resetLibrary=()=>{setSearch('');setFilter('All');setShelf('All');setGenre('All');setRegion('Everywhere');setLibraryPage(0);};
  const openCollection=(value:string)=>{resetLibrary();setRegion(value);setFiltersOpen(false);navigate('library');};
  const filteredWords=savedWords.filter(w=>wordFilter==='All'||(wordFilter==='Known'?w.mastered:!w.mastered));

  const nav=(bottom=false)=><View style={{
    flexDirection:bottom?'row':'column',gap:bottom?0:5,paddingHorizontal:bottom?10:16,
    paddingTop:bottom?9:0,paddingBottom:bottom?8:0,backgroundColor:C.white,
    borderTopWidth:bottom?1:0,borderColor:C.line,
  }}>{tabs.map(t=>{
    const active=tab===t.id||(bottom&&tab==='words'&&t.id==='practice');
    return <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{selected:active}} onPress={()=>navigate(t.id)}
      style={({pressed})=>({flex:bottom?1:undefined,flexDirection:bottom?'column':'row',alignItems:'center',gap:bottom?5:13,minHeight:bottom?57:51,paddingHorizontal:bottom?3:15,paddingVertical:bottom?5:13,borderRadius:11,backgroundColor:!bottom&&active?C.mint:'transparent',opacity:pressed?.65:1})}>
      <View style={{width:bottom?46:25,height:26,alignItems:'center',justifyContent:'center',backgroundColor:bottom&&active?C.mint:'transparent',borderRadius:13}}><Icon name={t.icon} color={active?C.greenDark:C.muted} size={22}/></View>
      <Text style={{fontFamily:F.ui,fontSize:bottom?13:16,fontWeight:active?'600':'400',color:active?C.ink:C.muted}}>{t.label}</Text>
    </Pressable>;
  })}</View>;

  const dailyRhythm=<View style={{flex:1,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,padding:22,gap:18}}>
    <View style={[styles.between,{gap:12}]}><View style={{flex:1,gap:7}}><Text style={{fontFamily:F.ui,fontSize:16,fontWeight:'600',color:C.ink}}>Reading today</Text><Text style={styles.small}>Goal of {reader.goal} minutes in finished stories.</Text></View><ProgressRing fraction={todaySeconds/(reader.goal*60)} value={minutesLabel(todaySeconds)} label="min"/></View>
    <ReadingWeek days={days} sessions={sessions}/>
    <View style={[styles.between,{borderTopWidth:1,borderColor:C.line,paddingTop:16,gap:12}]}><View style={[styles.row,{gap:7}]}><Icon name="leaf" size={17} color={C.green}/><Text style={{fontFamily:F.ui,fontSize:14,color:C.ink}}>{streak>0?streak+' day'+(streak===1?'':'s')+' in a row':'Your next page counts'}</Text></View><TextLink label="View progress" onPress={()=>navigate('progress')}/></View>
  </View>;

  if(!ready)return <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:20,backgroundColor:C.paper}}><SproutLogo size={46}/><ActivityIndicator color={C.green}/><Text style={styles.body}>Opening your reading room…</Text></View>;
  return <>
    {story?<ReaderScreen key={story.id+':'+reader.id} story={story} readerId={reader.id} settings={settings} saveError={!!saveError} onComfortChange={updateComfort}
      initialPage={bookmark?.storyId===story.id?bookmark.page:0}
      initialSentence={bookmark?.storyId===story.id?bookmark.sentence:0}
      initialSeconds={bookmark?.storyId===story.id?bookmark.seconds??0:0}
      paused={parentOpen||parentGateOpen||customEditorOpen||wordModal!==null}
      onExit={()=>{setStoryId(null);setTab(readerReturnTab);}}
      onBookmark={saveBookmark} onFinish={onFinish} onWord={(word,s,curated)=>setWordModal({word,story:s,curated})} onParent={openParent}/>
    :<View style={{flex:1,flexDirection:'row',backgroundColor:C.paper}}>
      {desktop&&!immersive&&<View style={{width:224,backgroundColor:C.white,borderRightWidth:1,borderColor:C.line}}><ScrollView contentContainerStyle={{flexGrow:1,paddingTop:37}} showsVerticalScrollIndicator={false}>
        <View style={[styles.row,{paddingHorizontal:27,gap:10,marginBottom:48}]}><SproutLogo size={34}/><Text style={{fontFamily:F.display,fontSize:37,lineHeight:43,color:C.ink,letterSpacing:-1.8}}>sprout</Text></View>
        {nav()}
        <View style={{marginTop:26,paddingHorizontal:29,paddingTop:23,borderTopWidth:1,borderColor:C.line,marginHorizontal:0,gap:8}}>
          <Text style={{fontFamily:F.ui,fontSize:13,letterSpacing:1,color:C.muted,marginBottom:6}}>YOUR COLLECTION</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Open saved words" onPress={()=>navigate('words')} style={({pressed})=>({flexDirection:'row',gap:10,alignItems:'center',minHeight:45,opacity:pressed?.6:1})}><Icon name="leaf" size={19} color={tab==='words'?C.greenDark:C.muted}/><Text style={{fontFamily:F.ui,fontSize:15,color:tab==='words'?C.ink:C.muted,flex:1}}>Saved words</Text><Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>{savedWords.length}</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open favorite stories" onPress={()=>{resetLibrary();setShelf('Favorites');navigate('library');}} style={({pressed})=>({flexDirection:'row',gap:10,alignItems:'center',minHeight:45,opacity:pressed?.6:1})}><Icon name="heart" size={19} color={C.muted}/><Text style={{fontFamily:F.ui,fontSize:15,color:C.muted,flex:1}}>Favorite stories</Text><Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>{favorites.size}</Text></Pressable>
        </View>
        <View style={{flex:1}}/>
        <View style={{marginHorizontal:28,paddingVertical:22,borderTopWidth:1,borderColor:C.line,gap:5}}><Text style={{fontFamily:F.display,fontSize:21,lineHeight:29,color:C.ink}}>A world in every story.</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:21,color:C.muted}}>Made for curious minds.</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open grown-up area" onPress={openParent} style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:11,paddingHorizontal:29,minHeight:65,borderTopWidth:1,borderColor:C.line,opacity:pressed?.6:1})}><Icon name="parent" size={20} color={C.muted}/><Text style={{fontFamily:F.ui,fontSize:14,color:C.muted}}>For grown-ups</Text></Pressable>
      </ScrollView></View>}
      <View style={{flex:1,minWidth:0}}>
        {!immersive&&<View style={[styles.between,{minHeight:desktop?80:62,paddingHorizontal:horizontalPadding,gap:16,backgroundColor:C.paper}]}>
          {desktop?<View style={[styles.row,{gap:9}]}><Text style={{fontFamily:F.ui,fontSize:14,color:C.muted}}>Your reading room</Text><Text style={{color:'#A8B1AA'}}> / </Text><Text style={{fontFamily:F.ui,fontSize:14,color:C.ink,fontWeight:'500'}}>{titleFor(tab)}</Text></View>
            :<View style={[styles.row,{gap:8}]}><SproutLogo size={28}/><Text style={{fontFamily:F.display,fontSize:32,lineHeight:38,letterSpacing:-1.5,color:C.ink}}>sprout</Text></View>}
          <Pressable accessibilityRole="button" accessibilityLabel={'Open grown-up area for '+reader.name} onPress={openParent}
            style={({pressed})=>({flexDirection:'row',flexShrink:1,minWidth:0,gap:9,alignItems:'center',minHeight:46,paddingVertical:5,paddingLeft:7,paddingRight:10,borderRadius:24,backgroundColor:C.white,borderWidth:1,borderColor:C.line,opacity:pressed?.7:1})}>
            <View style={{width:31,height:31,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:C.greenDark}}><Text style={{fontFamily:F.display,fontSize:18,color:'#F2E6C7'}}>{reader.name.charAt(0).toUpperCase()}</Text></View>
            <Text numberOfLines={1} style={{fontFamily:F.ui,fontSize:14,fontWeight:'500',color:C.ink,maxWidth:100,flexShrink:1,minWidth:0}}>{reader.name}</Text><Icon name="chevron-down" size={14} color={C.muted}/>
          </Pressable>
        </View>}
        {tab==='practice'?<PracticeScreen key={reader.id} history={practices} embedded level={reader.level} speechRate={settings.speechRate} initialActivity={initialActivity} onComplete={savePractice} onClose={()=>navigate('home')} onWords={()=>navigate('words')} savedWordCount={savedWords.length} onActivityChange={handlePracticeActivityChange}/>
        :<ScrollView key={tab+':'+reader.id+':'+(tab==='library'?safePage:0)} contentContainerStyle={{paddingHorizontal:horizontalPadding,paddingTop:compact?6:18,paddingBottom:50}} keyboardShouldPersistTaps="handled">
          <View onLayout={e=>setMeasuredWidth(e.nativeEvent.layout.width)} style={{width:'100%',maxWidth:1240,alignSelf:'center',gap:compact?20:30}}>
            {saveError&&<Pressable accessibilityRole="button" onPress={openParent} style={{backgroundColor:C.peach,padding:16,borderRadius:12}}><Text style={{fontFamily:F.ui,fontSize:14,lineHeight:22,color:'#86472D'}}>{saveError} Open the grown-up area for details.</Text></Pressable>}

            {tab==='home'&&<>
              <View style={[styles.between,{alignItems:'flex-end',gap:18}]}>
                <View style={{gap:7,flex:1}}>
                  <Heading style={{fontSize:compact?34:46,lineHeight:compact?41:54,letterSpacing:-1}}>Hello, {reader.name}!</Heading>
                  <Body>{hasBookmark?'Pick up where you left off.':'Read a story or choose one from the library.'}</Body>
                </View>
                {!compact&&<View style={{alignItems:'flex-end',gap:6,paddingBottom:3}}><Text style={{fontFamily:F.display,fontSize:24,color:C.ink}}>{new Date().toLocaleDateString(undefined,{weekday:'long'})}</Text><Text style={styles.small}>{new Date().toLocaleDateString(undefined,{month:'long',day:'numeric'})}</Text></View>}
              </View>
              <View style={{flexDirection:splitHero?'row':'column',gap:splitHero?28:22,alignItems:'stretch'}}>
                <View style={{width:heroWidth,gap:8}}>
                  <FeaturedStory story={continueStory} width={heroWidth} resumePage={hasBookmark?Math.min(bookmark!.page+1,continueStory.paragraphs.length):undefined} onRead={()=>startStory(continueStory.id)} favorite={favorites.has(continueStory.id)} onFavorite={()=>toggleFavorite(continueStory.id)}/>
                  <View style={[styles.between,{gap:12,paddingHorizontal:2}]}><Text style={{fontFamily:F.ui,fontSize:13,color:C.muted,flex:1}}>{continueStory.level} · {continueStory.wordCount} words</Text><TextLink label={planOpen?'Hide suggestion':'Why this story?'} onPress={()=>setPlanOpen(v=>!v)}/></View>
                  {planOpen&&<View style={{padding:18,backgroundColor:C.mint,borderRadius:12,gap:10}}><Text style={{fontFamily:F.ui,fontSize:16,fontWeight:'600',color:C.ink}}>{hasBookmark?'Your bookmark is waiting':plan.headline}</Text><Body>{hasBookmark?'This is the story you last left open. Finish at your own pace, or choose another story from the library.':plan.reason}</Body>{plan.readyToExploreNextBand&&<TextLink label="Explore reading groups with a grown-up" onPress={openParent}/>}</View>}
                </View>
                {splitHero&&<View style={{width:310,gap:22}}>
                  {dailyRhythm}
                  <Pressable accessibilityRole="button" accessibilityLabel={'Open '+practiceActivities.find(a=>a.id===plan.practiceActivity)?.title+' practice'} onPress={()=>openPractice(plan.practiceActivity as PracticeActivity)}
                    style={({pressed})=>({padding:24,gap:12,borderRadius:18,backgroundColor:'#E6EEE4',borderWidth:1,borderColor:'#D5E0D2',opacity:pressed?.8:1})}>
                    <View style={[styles.row,{gap:8}]}><Icon name="play" size={16} color={C.green}/><Label>MAKE A LITTLE DISCOVERY</Label></View>
                    <Heading style={{fontSize:27,lineHeight:34}}>{practiceActivities.find(a=>a.id===plan.practiceActivity)?.title??'A little practice'}</Heading>
                    <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:23,color:C.muted}}>{practiceActivities.find(a=>a.id===plan.practiceActivity)?.subtitle} Five questions, at your pace.</Text>
                    <Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'600',color:C.green,textDecorationLine:'underline',paddingTop:3}}>Start a practice</Text>
                  </Pressable>
                </View>}
              </View>
              {!splitHero&&<View style={[styles.row,{gap:18,borderTopWidth:1,borderBottomWidth:1,borderColor:C.line,paddingVertical:19}]}><ProgressRing size={70} fraction={todaySeconds/(reader.goal*60)} value={minutesLabel(todaySeconds)} label="min"/><View style={{flex:1,gap:5}}><Text style={{fontFamily:F.ui,fontSize:16,fontWeight:'600',color:C.ink}}>Reading today</Text><Text style={styles.small}>Goal of {reader.goal} minutes in finished stories.</Text><TextLink label="See your progress" onPress={()=>navigate('progress')}/></View></View>}
              <View style={{gap:22}}><SectionHeading title="More for you" detail={'More stories in '+reader.level+'.'} action="Browse all" onAction={()=>{resetLibrary();navigate('library');}}/><View style={{flexDirection:'row',flexWrap:'wrap',columnGap:gap,rowGap:30}}>{homeStories.map(s=>renderBook(s,homeBookWidth))}</View></View>
              <View style={{gap:21,paddingTop:5}}><SectionHeading title="A world of stories" detail="Different places. So much to discover."/>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:16,paddingBottom:8}}>{collections.map(collection=><Pressable key={collection.region} accessibilityRole="button" accessibilityLabel={'Explore '+collection.title.toLowerCase()} onPress={()=>openCollection(collection.region)}
                  style={({pressed})=>({width:compact?288:Math.max(285,(contentWidth-32)/3),height:144,flexDirection:'row',overflow:'hidden',borderRadius:14,backgroundColor:C.white,borderWidth:1,borderColor:C.line,opacity:pressed?.8:1})}>
                  <View style={{flex:1,padding:19,gap:9,justifyContent:'center'}}><Text style={{fontFamily:F.display,fontSize:22,lineHeight:28,color:C.ink}}>{collection.title}</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:19,color:C.muted}}>{collection.detail}</Text></View>
                  <StoryArt id={collection.cover} width={100} height={144}/>
                </Pressable>)}</ScrollView>
              </View>
              {!splitHero&&<View style={{borderTopWidth:1,borderColor:C.line,paddingTop:26,gap:14}}><Label>YOUR NEXT LITTLE DISCOVERY</Label><Heading>{practiceActivities.find(a=>a.id===plan.practiceActivity)?.title??'A little practice'}</Heading><Body>Five questions to build a skill, at your pace.</Body><Button secondary label="Start a practice" icon="play" onPress={()=>openPractice(plan.practiceActivity as PracticeActivity)} style={{alignSelf:'flex-start'}}/></View>}
            </>}

            {tab==='library'&&<>
              <Heading style={{fontSize:compact?34:46,lineHeight:compact?41:54}}>Library</Heading>
              <View style={{gap:22}}>
                <View style={[styles.row,{gap:12,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:12,paddingLeft:18,paddingRight:7,minHeight:56}]}>
                  <Icon name="search" size={21} color={C.muted}/><TextInput accessibilityLabel="Search stories" placeholder="Story, topic or place" placeholderTextColor={C.muted} value={search} onChangeText={setSearch} style={{flex:1,minWidth:0,fontFamily:F.ui,fontSize:16,color:C.ink,paddingVertical:17}}/>
                  {search!==''&&<IconButton name="close" label="Clear story search" onPress={()=>setSearch('')} style={{width:44,height:44,borderWidth:0,backgroundColor:'transparent'}}/>}
                  <Pressable accessibilityRole="button" accessibilityLabel="Filter stories" accessibilityState={{expanded:filtersOpen}} onPress={()=>setFiltersOpen(x=>!x)} style={({pressed})=>({width:46,height:44,alignItems:'center',justifyContent:'center',borderRadius:9,backgroundColor:filtersOpen?C.mint:'transparent',opacity:pressed?.6:1})}><Icon name="filter" size={22} color={C.green}/></Pressable>
                </View>
                <ShelfTabs items={[{id:'All',label:'All stories'},{id:'Favorites',label:'Favorites'},{id:'Unread',label:'Unread'}]} value={shelf} onChange={setShelf}/>
                <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(['All','Starting','Growing','Stretching'] as const).map(l=><Chip key={l} label={l==='All'?'All levels':l} selected={filter===l} onPress={()=>setFilter(l)}/>)}</View>
                {filtersOpen&&<View style={{gap:17,padding:20,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:14}}>
                  <View style={{gap:10}}><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'600',color:C.ink}}>Kind of story</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(['All','Fiction','Nonfiction'] as const).map(x=><Chip key={x} label={x==='All'?'All kinds':x} selected={genre===x} onPress={()=>setGenre(x)}/>)}</View></View>
                  <View style={{gap:10}}><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'600',color:C.ink}}>Explore a place</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{['Everywhere',...new Set(stories.map(s=>s.region).filter((x):x is string=>!!x))].map(x=><Chip key={x} label={x} selected={region===x} onPress={()=>setRegion(x)}/>)}</View></View>
                </View>}
                <View style={[styles.between,{gap:12}]}><Text accessibilityLiveRegion="polite" style={[styles.small,{flex:1}]}>{visibleStories.length} {visibleStories.length===1?'story':'stories'}{region!=='Everywhere'?' · '+region:''}{genre!=='All'?' · '+genre:''}</Text>{(filtering||shelf!=='All')&&<TextLink label="Reset filters" onPress={resetLibrary}/>}</View>
              </View>
              {visibleStories.length===0?<Empty title={filtering?'No stories match.':'No stories on this shelf yet.'} text={shelf==='Favorites'&&!filtering?'Save a story with the heart to keep it here.':'Try a different search or clear a filter.'}><Button secondary label="Show all stories" onPress={resetLibrary}/></Empty>
                :<View style={{flexDirection:'row',flexWrap:'wrap',columnGap:gap,rowGap:34}}>{pageStories.map(s=>renderBook(s,bookWidth))}</View>}
              {visibleStories.length>12&&<View style={{gap:15,paddingTop:24,borderTopWidth:1,borderColor:C.line}}>
                <Text style={[styles.small,{textAlign:'center'}]}>Page {safePage+1} of {pageCount}</Text>
                <View style={{flexDirection:'row',gap:12,justifyContent:'center'}}><Button secondary style={{flex:1,maxWidth:230}} label="Previous stories" disabled={safePage===0} onPress={()=>setLibraryPage(safePage-1)}/><Button secondary style={{flex:1,maxWidth:230}} label="Next stories" disabled={safePage===pageCount-1} onPress={()=>setLibraryPage(safePage+1)}/></View>
              </View>}
            </>}

            {tab==='words'&&<>
              <View style={{gap:10}}><TextLink label="Back to Practice" onPress={()=>navigate('practice')}/><Heading style={{fontSize:compact?41:50,lineHeight:compact?48:59,letterSpacing:-1.2}}>Saved words</Heading><Body>Listen, practice, and make each word your own.</Body></View>
              <View style={{flexDirection:'row',borderTopWidth:1,borderBottomWidth:1,borderColor:C.line,paddingVertical:5}}><Stat value={savedWords.length} label="Words collected" icon="leaf"/><View style={{width:1,backgroundColor:C.line,marginVertical:18}}/><Stat value={savedWords.filter(w=>w.mastered).length} label="Words you know" icon="check"/></View>
              {savedWords.length>0&&<><ShelfTabs items={[{id:'All',label:'All words'},{id:'Learning',label:'Learning'},{id:'Known',label:'Known'}]} value={wordFilter} onChange={setWordFilter}/>
                <View style={{flexDirection:'row',flexWrap:'wrap',gap:24}}>{filteredWords.map(w=><View key={w.word} style={{width:wordWidth,paddingVertical:23,paddingHorizontal:25,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:14,gap:14}}>
                  <View style={[styles.between,{gap:12}]}><Heading style={{fontSize:31,lineHeight:39,flex:1,flexShrink:1}}>{w.word}</Heading><IconButton name="volume" label={'Hear the word '+w.word} onPress={()=>setWordModal({word:w,story:stories.find(s=>s.id===w.storyId)??stories[0],curated:true})} style={{flexShrink:0}}/></View>
                  <Body>{w.definition}</Body><View style={{borderTopWidth:1,borderColor:C.line,paddingTop:6}}><Button quiet style={{justifyContent:'flex-start',paddingHorizontal:0}} label={w.mastered?'Keep practicing':'I know this word'} icon={w.mastered?'refresh':'check'} onPress={()=>setData(d=>({...d,words:d.words.map(x=>x.readerId===reader.id&&x.word===w.word?{...x,mastered:!x.mastered}:x)}))}/></View>
                </View>)}</View>
                {filteredWords.length===0&&<Empty title={wordFilter==='Known'?'A little practice goes a long way.':'You know your saved words.'} text={wordFilter==='Known'?'When a word feels familiar, mark it as a word you know.':'Find more words in a story, or revisit a favorite.'}/>}
              </>}
              {savedWords.length===0&&<Empty title="Your collection begins with a word." text="Tap a word while reading and save it here. You can also start with one below."/>}
              <View style={{gap:20}}><SectionHeading title="A few words to discover"/><View style={{flexDirection:'row',gap:10,flexWrap:'wrap'}}>{recommended.vocabulary.map(w=><Button key={w.word} secondary label={w.word} icon="volume" onPress={()=>setWordModal({word:w,story:recommended,curated:true})}/>)}</View></View>
            </>}

            {tab==='progress'&&<>
              <View style={{gap:11}}><Label>YOUR READING JOURNEY</Label><Heading style={{fontSize:compact?41:51,lineHeight:compact?48:59,letterSpacing:-1.5}}>Look at you grow.</Heading><Body>Every finished story becomes part of your story.</Body></View>
              <View style={{flexDirection:'row',borderTopWidth:1,borderBottomWidth:1,borderColor:C.line,paddingVertical:6}}>
                <Stat value={completed.size} label="Stories explored" icon="book"/><View style={{width:1,backgroundColor:C.line,marginVertical:22}}/><Stat value={minutesLabel(totalSeconds)} label="Reading minutes" icon="clock"/><View style={{width:1,backgroundColor:C.line,marginVertical:22}}/><Stat value={streak} label="Day streak" icon="leaf"/>
              </View>
              <View style={{flexDirection:contentWidth>=800?'row':'column',gap:28}}>
                <View style={{flex:1,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,padding:compact?22:30,gap:26}}>
                  <SectionHeading title="Your reading week" detail="Minutes read in the last seven days"/>
                  <View style={{flexDirection:'row',minHeight:175,alignItems:'flex-end',gap:compact?4:22}}>{days.map(d=>{
                    const seconds=sessions.filter(s=>localDateKey(new Date(s.completedAt))===localDateKey(d)).reduce((n,s)=>n+s.seconds,0);
                    const max=Math.max(reader.goal*60,...days.map(day=>sessions.filter(s=>localDateKey(new Date(s.completedAt))===localDateKey(day)).reduce((n,s)=>n+s.seconds,0)));
                    return <View key={localDateKey(d)} accessible accessibilityLabel={d.toLocaleDateString()+', '+readingTime(seconds)} style={{flex:1,alignItems:'center',gap:10}}>
                      <Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>{minutesLabel(seconds)}</Text>
                      <View style={{width:'100%',maxWidth:48,height:Math.max(4,seconds/max*116),backgroundColor:seconds>0?C.green:C.line,borderTopLeftRadius:6,borderTopRightRadius:6}}/>
                      <Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>{d.toLocaleDateString(undefined,{weekday:'short'}).slice(0,3)}</Text>
                    </View>;
                  })}</View>
                  <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:21,color:C.muted}}>Time in finished story lessons, grouped by finish date. Read at your own pace.</Text>
                </View>
                <View style={{width:contentWidth>=800?285:'100%',gap:22,backgroundColor:C.mint,borderRadius:18,padding:27,justifyContent:'center'}}>
                  <Label>THIS WEEK</Label><Text style={{fontFamily:F.display,fontSize:66,lineHeight:74,color:C.greenDark,letterSpacing:-2}}>{weekly.thisWeek.lessons}</Text>
                  <Heading style={{fontSize:27,lineHeight:33}}>{weekly.thisWeek.lessons===1?'story finished':'stories finished'}</Heading>
                  <Body>{weekly.thisWeek.lessons===0?'Your next story is a lovely place to start.':weekly.change.lessons>0?weekly.change.lessons+' more than the previous week.':'You’re finding your own reading rhythm.'}</Body>
                  <View style={{borderTopWidth:1,borderColor:'#C9D9CD',paddingTop:18,gap:10}}><Text style={{fontFamily:F.ui,fontSize:14,color:C.greenDark}}>{weekly.thisWeek.daysPracticed} days with a finished story</Text><Text style={{fontFamily:F.ui,fontSize:14,color:C.greenDark}}>{practices.length} skill activities completed in total</Text></View>
                </View>
              </View>
              <View style={{gap:20}}><SectionHeading title="Moments to remember"/>
                <View style={{borderTopWidth:1,borderColor:C.line}}>{[
                  {title:'Your first story',detail:'Finish one story',earned:sessions.length>=1,icon:'book'},
                  {title:'Word collector',detail:'Save four words',earned:savedWords.length>=4,icon:'leaf'},
                  {title:'Finding your rhythm',detail:'Read three days in a row',earned:streak>=3,icon:'star'},
                  {title:'A curious mind',detail:'Finish three skill activities',earned:practices.length>=3,icon:'play'},
                ].map(b=><View key={b.title} style={{flexDirection:'row',gap:17,alignItems:'center',paddingVertical:20,borderBottomWidth:1,borderColor:C.line}}>
                  <View style={{width:48,height:48,borderRadius:24,backgroundColor:b.earned?C.greenDark:'#EDF0EC',alignItems:'center',justifyContent:'center'}}><Icon name={b.icon} color={b.earned?'#E8D7A9':'#89958D'} size={21}/></View>
                  <View style={{flex:1,gap:5}}><Text style={{fontFamily:F.ui,fontSize:16,fontWeight:'600',color:C.ink}}>{b.title}</Text><Text style={styles.small}>{b.detail}</Text></View>
                  {b.earned?<View style={[styles.row,{gap:6}]}><Icon name="check" size={16} color={C.green}/><Text style={{fontFamily:F.ui,fontSize:13,color:C.green}}>Earned</Text></View>:<Icon name="lock" size={17} color="#87958C"/>}
                </View>)}</View>
              </View>
              {sessions.length===0?<Empty title="A new chapter starts here." text="Finish a story and its questions to begin your reading history."><Button label="Choose a story" icon="book" onPress={()=>navigate('library')}/></Empty>
              :<View style={{gap:19}}><SectionHeading title="Your reading history" detail={totalCorrect+' of '+totalQuestions+' story questions answered correctly'}/>
                {sessions.slice(0,10).map(s=>{
                  const historyStory=stories.find(b=>b.id===s.storyId);
                  return <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={'Revisit '+(historyStory?.title??'completed story')} disabled={!historyStory} onPress={()=>historyStory&&startStory(historyStory.id)} style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:16,paddingBottom:19,borderBottomWidth:1,borderColor:C.line,opacity:pressed?.7:1})}>
                    <View style={{width:67,height:75,borderRadius:8,overflow:'hidden'}}><StoryArt id={historyStory?.id??''} width={67} height={75}/></View>
                    <View style={{flex:1,gap:7}}><Text style={{fontFamily:F.display,fontSize:21,lineHeight:27,color:C.ink}}>{historyStory?.title??'Completed story'}</Text><Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>{new Date(s.completedAt).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · {readingTime(s.seconds)}</Text></View>
                    <View style={{alignItems:'flex-end',gap:5}}><Text style={{fontFamily:F.ui,fontSize:17,fontWeight:'600',color:C.green}}>{s.correct}/{s.total}</Text><Text style={{fontFamily:F.ui,fontSize:13,color:C.muted}}>questions</Text></View>
                  </Pressable>;
                })}
                <TextLink label="Open reports for grown-ups" onPress={openParent}/>
              </View>}
            </>}
            <View style={{paddingTop:14,borderTopWidth:1,borderColor:C.line,flexDirection:'row',alignItems:'center',gap:8,justifyContent:'center'}}><Icon name="leaf" size={14} color="#8C9A90"/><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:20,color:C.muted,textAlign:'center'}}>A little reading. A world of possibility.</Text></View>
          </View>
        </ScrollView>}
        {!desktop&&!immersive&&nav(true)}
      </View>
    </View>}
    {parentOpen&&<ParentPanel data={data} setData={setData} close={()=>setParentOpen(false)} reset={()=>{setStoryId(null);setWordModal(null);resetData();}} saveError={saveError} stories={stories} onAddStory={()=>{setParentOpen(false);setCustomEditorOpen(true);}}/>}
    {parentGateOpen&&<ParentGate lock={data.parentLock} onCancel={()=>setParentGateOpen(false)} onUnlock={()=>{setParentGateOpen(false);setParentOpen(true);}} onSetup={lock=>{setData(d=>({...d,parentLock:lock}));setParentGateOpen(false);setParentOpen(true);}}/>}
    {customEditorOpen&&<CustomStoryEditor onClose={()=>{setCustomEditorOpen(false);setParentOpen(true);}} onSave={newStory=>{setData(d=>({...d,customStories:[...(d.customStories??[]),newStory].slice(-100)}));setStoryId(null);setStoryReaderId(null);resetLibrary();setTab('library');}}/>}
    {wordModal&&<WordSheet word={wordModal.word} settings={settings} saveError={!!saveError} curated={wordModal.curated} saved={savedWords.some(w=>normalize(w.word)===normalize(wordModal.word.word))} rate={settings.speechRate} onSave={saveWord} onClose={()=>setWordModal(null)}/>}
  </>;
}
export default function App(){
  return <SafeAreaProvider><StatusBar style="dark"/><SafeAreaView edges={['top','bottom']} style={{flex:1,backgroundColor:C.paper}}><AppContent/></SafeAreaView></SafeAreaProvider>;
}
