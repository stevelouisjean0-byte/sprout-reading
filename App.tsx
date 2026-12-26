import {RoutineCard, PaperActivity, RoutineDone} from './src/DailyRoutine';
import {useDailyReading} from './src/useDailyReading';
import {addPaperStep} from './src/daily-reading';
import {collectWords,markWord} from './src/practice-words';
import {PracticeWordsCard,PracticeWordsScreen} from './src/PracticeWords';
import {WordPath, PathCard} from './src/WordPath';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Platform,Pressable,ScrollView,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {useFonts} from 'expo-font';
import {formatMinutes as minutesLabel,readingTime} from './src/reading-flow';
import {storyCatalog} from './src/catalog';
import {AppData,Grade,Level,Reader,Session,Story,Vocabulary,ReadingComfort} from './src/types';
import {useAppData} from './src/useAppData';
import {BROWSER_WARNING} from './src/progress-storage';
import {addStory,computeStreak,localDateKey,normalize,storyMatches} from './src/reading-engine';
import {Icon,SproutLogo,StoryArt} from './src/Artwork';
import {Body,BuddyBadge,Button,C,F,R,LEVEL,Chip,Empty,Heading,IconButton,Label,Stat,Text,TrioBadge,fontFiles,fontState,shadow,styles} from './src/ui';
import {BookCard,BookLabels,FeaturedStory,RecommendedBook,LevelLandCard,LevelMeta,ProgressRing,ReadingWeek,SectionHeading,ShelfTabs,TextLink} from './src/Premium';
import {WelcomeScreen} from './src/WelcomeScreen';
import {ReaderScreen} from './src/ReaderScreen';
import {ParentPanel} from './src/ParentPanel';
import {WordSheet} from './src/WordSheet';
import {ParentGate} from './src/ParentGate';
import {Garden} from './src/Garden';
import {garden,type Topic} from './src/growth';
import {PracticeScreen} from './src/PracticeScreen';
import {CustomStoryEditor} from './src/CustomStoryEditor';
import {OfflineBadge,OfflineNotice} from './src/OfflineBooks';
import {useOfflineBooks} from './src/useOfflineBooks';
import {recommendBook} from './src/recommend';
import {canSwitch} from './src/grown-up-session';
import {collectStars} from './src/stars';
import {bankEntry,dropWord,everydayWords,keepWord} from './src/word-bank';
import {WordCard} from './src/WordBank';
import {StarBalance,StarCard,StarEarned} from './src/StarCards';
import {useGrownUpSession} from './src/useGrownUpSession';
import {ViewSwitch} from './src/ViewSwitch';
import {SightAloud,SightAloudCard} from './src/SightAloud';
import {addSightSet,nextSightSet} from './src/sight-sets';
import {onlineApproval,onlineIntro,readsAloud} from './src/reading-aloud';
import {isLocked} from './src/family-plan';
import {PlanBadge,PlanCard,PlanDoor} from './src/FamilyPlanPage';
import {useFamilyPlan} from './src/useFamilyPlan';
import {askForMicrophone,listensOnDevice} from './src/useReadingVoice';
import {allGrades,gradeOf,shortGrade,topicOf,topicOrder,type BookTopic} from './src/book-labels';
import {emptyShelf,shelfStories,shelves,type Shelf} from './src/shelves';
import {buildLearningPlan,getWeeklySummary} from './src/learning-plan';
import {practiceActivities,type PracticeActivity,type PracticeResult as ActivityResult} from './src/phonics-content';

const libraryIds=new Set(storyCatalog.map(s=>s.id));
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

function AppContent({fontsSettled}:{fontsSettled:boolean}){
  const {width,fontScale}=useWindowDimensions();
  const desktop=width>=1100;const compact=width<600;
  const {data,setData,ready,saveError,resetData}=useAppData();
  const [welcomed,setWelcomed]=useState(false);
  const [tab,setTab]=useState<Tab>('home');
  const [pathReader,setPathReader]=useState<string|null>(null);
  const [wordsReader,setWordsReader]=useState<string|null>(null);
  const [sightSet,setSightSet]=useState<{words:string[];key:number}|null>(null);
  // Leaving a story after a device reset must not bring any of its words back.
  const wiped=useRef(false);
  useEffect(()=>{wiped.current=false;},[data]);
  // Every kind of star comes from the saved records, so one place keeps the balance for all readers.
  useEffect(()=>{if(ready)setData(collectStars);},[data,ready,setData]);
  const {session:grownUp,send:sendGrownUp}=useGrownUpSession();
  const [parentGate,setParentGate]=useState<'settings'|'listening'|null>(null);
  const family=useFamilyPlan();
  // The story a child just asked for, while it waits for the family plan.
  const [wanted,setWanted]=useState<Story|null>(null);
  const [planDoor,setPlanDoor]=useState(false);
  const [customEditorOpen,setCustomEditorOpen]=useState(false);
  const [initialActivity,setInitialActivity]=useState<PracticeActivity|undefined>();
  const [workshop,setWorkshop]=useState<Topic|undefined>();
  const [practiceActive,setPracticeActive]=useState(false);
  const [shelf,setShelf]=useState<Shelf>('All');
  const [bookGrade,setBookGrade]=useState<Grade|'All'>('All');
  const [topic,setTopic]=useState<BookTopic|'All'>('All');
  const [genre,setGenre]=useState<'All'|'Fiction'|'Nonfiction'>('All');
  const [region,setRegion]=useState('Everywhere');
  const [shortOnly,setShortOnly]=useState(false);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [libraryPage,setLibraryPage]=useState(0);
  const [storyId,setStoryId]=useState<string|null>(null);
  const [storyReaderId,setStoryReaderId]=useState<string|null>(null);
  const [readerReturnTab,setReaderReturnTab]=useState<Tab>('home');
  const [measuredWidth,setMeasuredWidth]=useState(0);
  const [filter,setFilter]=useState<'All'|Level>('All');
  const [search,setSearch]=useState('');
  const [wordFilter,setWordFilter]=useState<'All'|'Learning'|'Known'>('All');
  const [wordModal,setWordModal]=useState<{word:Vocabulary;story:Story;curated:boolean;sentence?:string}|null>(null);
  const stories=useMemo(()=>[...storyCatalog,...(data.customStories??[])],[data.customStories]);
  const reader=data.readers.find(r=>r.id===data.activeReaderId)??data.readers[0];
  const offline=useOfflineBooks(stories);
  const sessions=data.sessions.filter(s=>s.readerId===reader.id);
  const savedWords=data.words.filter(w=>w.readerId===reader.id).sort((a,b)=>a.word.localeCompare(b.word));
  const completed=new Set(sessions.map(s=>s.storyId));
  const practices=(data.practices??[]).filter(p=>p.readerId===reader.id);
  const settings={...data.settings,...reader.comfort,textSize:reader.comfort?.textSize??data.settings.textSize,speechRate:reader.comfort?.speechRate??data.settings.speechRate};
  const favorites=new Set((data.favorites??[]).filter(f=>f.readerId===reader.id).map(f=>f.storyId));
  const stats=garden(sessions,practices,savedWords,reader.paperSteps);
  const weekly=getWeeklySummary(sessions,savedWords.length);
  const bookmark=data.bookmarks.find(b=>b.readerId===reader.id);
  const waits=(s:Story)=>isLocked(family,s.id,libraryIds,bookmark?.storyId);
  // Everything Sprout suggests comes from the stories this reader can open now.
  const open=stories.filter(s=>!waits(s));
  const plan=buildLearningPlan(open,reader.level,sessions,practices);
  const openStory=stories.find(s=>s.id===bookmark?.storyId);
  const nextBook=recommendBook(open,reader.level,sessions,favorites,openStory?.id,open.length===stories.length);
  const recommended=nextBook?.story??open[0];
  const continueStory=openStory??recommended;
  const daily=useDailyReading(reader,practices,continueStory.id);
  const dailyWord=daily.screen==='word';
  const dailyStory=daily.screen==='story';
  // A story that is on screen stays there, even if the plan ends while it is being read.
  const routineStory=(dailyStory?stories:open).find(s=>s.id===daily.run.storyId)??continueStory;
  const parentOpen=grownUp.state==='inside'&&!customEditorOpen;
  const covered=parentOpen||planDoor||parentGate!==null||customEditorOpen||wordModal!==null;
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
  const homeStories=stories.filter(s=>s.level===reader.level&&s.id!==continueStory.id&&s.id!==recommended.id)
    .sort((a,b)=>Number(waits(a))-Number(waits(b))||Number(completed.has(a.id))-Number(completed.has(b.id))).slice(0,homeColumns);
  const splitHero=contentWidth>=850;
  const heroWidth=splitHero?contentWidth-310-28:contentWidth;
  const wordWidth=contentWidth>=750?(contentWidth-24)/2:contentWidth;
  const story=dailyStory?routineStory:storyReaderId===reader.id?stories.find(s=>s.id===storyId):undefined;
  const immersive=tab==='practice'&&practiceActive;
  useEffect(()=>{setPathReader(null);setWordsReader(null);setSightSet(null);setStoryId(null);setStoryReaderId(null);setInitialActivity(undefined);setWorkshop(undefined);setPracticeActive(false);setWordFilter('All');setFiltersOpen(false);setWordModal(null);resetLibrary();},[reader.id]);
  useEffect(()=>{setFilter(reader.groupShelf?reader.level:'All');setLibraryPage(0)},[reader.id,reader.level,reader.groupShelf]);
  const handlePracticeActivityChange=useCallback((active:boolean)=>{setPracticeActive(active);if(!active){setInitialActivity(undefined);setWorkshop(undefined)}},[]);
  useEffect(()=>{
    if(Platform.OS!=='web'||typeof document==='undefined')return;
    const sheet=document.createElement('style');
    // Animate controls only. Inline story words are also buttons, and a color
    // transition would briefly highlight both the old word and the next one.
    sheet.textContent='[role="button"]:focus-visible,[role="radio"]:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #B87A00!important;outline-offset:3px}div[role="button"],div[role="radio"]{transition:transform .12s ease,opacity .12s ease,background-color .12s ease}@media (prefers-reduced-motion:reduce){div[role="button"],div[role="radio"]{transition:none}}::selection{background:#CFEBD9;color:#1C2B24}body{background:#FBF6EB}';
    document.head.appendChild(sheet);return()=>sheet.remove();
  },[]);
  const startStory=(id:string)=>{
    const chosen=stories.find(s=>s.id===id);
    if(chosen&&waits(chosen)){setWanted(chosen);setPlanDoor(true);return;}
    setReaderReturnTab(tab);setStoryReaderId(reader.id);setStoryId(id);
  };
  // Built on the first save, not at startup.
  const everyday=useRef<{from:Story[];words:ReadonlySet<string>}|null>(null);
  /** Adds a word with its sentence. Says whether it was new, so the page can offer Undo only then. */
  const bankWord=(token:string,sentence:string|undefined,from:Story)=>{
    if(everyday.current?.from!==stories)everyday.current={from:stories,words:everydayWords(stories)};
    const entry=bankEntry(token,sentence,from,everyday.current.words);
    if(!entry)return;
    setData(d=>{const words=keepWord(d.words,entry,reader.id,from.id);return words===d.words?d:{...d,words};});
    return {word:entry.word,added:!savedWords.some(w=>normalize(w.word)===normalize(entry.word))};
  };
  const forgetWord=(word:string)=>setData(d=>({...d,words:dropWord(d.words,reader.id,word)}));
  const onFinish=(session:Session)=>{
    if(dailyStory)daily.completed('story');
    setData(d=>addStory(d,session));
  };
  const updateReader=(id:string,change:(r:Reader)=>Partial<Reader>)=>setData(d=>({...d,readers:d.readers.map(r=>r.id===id?{...r,...change(r)}:r)}));
  const saveBookmark=(page:number,seconds:number,sentence:number)=>setData(d=>({...d,bookmarks:[...d.bookmarks.filter(b=>b.readerId!==reader.id),{readerId:reader.id,storyId:story!.id,page,seconds,sentence}]}));
  const visibleStories=shelfStories(stories,shelf,sessions,favorites).filter(s=>(!shortOnly||s.wordCount<=100)&&(filter==='All'||s.level===filter)&&(bookGrade==='All'||gradeOf(s)===bookGrade)&&(topic==='All'||topicOf(s)===topic)&&(genre==='All'||s.genre===genre)&&(region==='Everywhere'||s.region===region)&&storyMatches(s,search));
  // The library is kept by topic, with the easier grades first. While some stories wait for the family plan, the open ones have the first shelf. Finished stories keep their own order, the newest first.
  const byTopic=shelf!=='Read';
  if(byTopic)visibleStories.sort((a,b)=>Number(waits(a))-Number(waits(b))||topicOrder.indexOf(topicOf(a))-topicOrder.indexOf(topicOf(b))||allGrades.indexOf(gradeOf(a)??'5')-allGrades.indexOf(gradeOf(b)??'5'));
  const filtering=shortOnly||!!search.trim()||filter!=='All'||region!=='Everywhere'||genre!=='All'||bookGrade!=='All'||topic!=='All';
  const pageCount=Math.max(1,Math.ceil(visibleStories.length/12));
  const safePage=Math.min(libraryPage,pageCount-1);
  const pageStories=visibleStories.slice(safePage*12,safePage*12+12);
  const someWait=visibleStories.some(waits),shelfOf=(s:Story)=>someWait&&!waits(s)?'Ready to read':topicOf(s);
  const pageTopics=byTopic?['Ready to read',...topicOrder].map(name=>({name,books:pageStories.filter(s=>shelfOf(s)===name)})).filter(group=>group.books.length):[{name:'',books:pageStories}];
  useEffect(()=>setLibraryPage(0),[bookGrade,topic,filter,search,genre,region,shelf,shortOnly,reader.id]);
  const navigate=(id:Tab)=>{if(id==='library'&&tab!=='library'&&reader.groupShelf)setFilter(reader.level);setWorkshop(undefined);setInitialActivity(undefined);setPracticeActive(false);setTab(id);};
  const aloud=readsAloud(reader);
  /** Only for a device that recognizes speech online. Everywhere else the microphone is already on. */
  const allowOnlineListening=(lock?:AppData['parentLock'])=>{
    setData(d=>({...d,...(lock?{parentLock:lock}:{}),settings:{...d.settings,voiceEnabled:true}}));
    setParentGate(null);
    void askForMicrophone();
  };
  const enterParent=()=>{if(canSwitch(grownUp,Date.now()))sendGrownUp('to-grown-up');else{sendGrownUp('lock');setParentGate('settings');}};
  const openParent=()=>enterParent();
  const sayWords=()=>setSightSet(last=>({words:nextSightSet(reader.level,reader.sightSets),key:(last?.key??0)+1}));
  const openWorkshop=(topic:Topic)=>{setInitialActivity(undefined);setWorkshop(topic);setPracticeActive(true);setTab('practice')};
  const openPractice=(activity?:PracticeActivity)=>{setWorkshop(undefined);setInitialActivity(activity);setPracticeActive(!!activity);setTab('practice');};
  const updateComfort=(patch:ReadingComfort)=>setData(d=>({...d,readers:d.readers.map(r=>r.id===reader.id?{...r,comfort:{...r.comfort,...patch}}:r)}));
  const toggleFavorite=(id:string)=>setData(d=>{const list=d.favorites??[];return {...d,favorites:list.some(f=>f.readerId===reader.id&&f.storyId===id)?list.filter(f=>!(f.readerId===reader.id&&f.storyId===id)):[...list,{readerId:reader.id,storyId:id}].slice(-1000)};});
  const savePractice=(result:ActivityResult)=>setData(d=>({...d,practices:[{...result,id:'practice-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),readerId:reader.id},...(d.practices??[])].slice(0,5000)}));
  // Shown only where the plan is sold: the way in when it is not on, and the timer during the free days.
  const openPlan=()=>{setWanted(null);setPlanDoor(true);};
  const planCard=family.selling&&(family.active===false||family.timer)&&<PlanCard total={storyCatalog.length} timer={family.timer} open={openPlan}/>;
  const renderBook=(s:Story,w:number)=><BookCard key={s.id} story={s} width={w} completed={completed.has(s.id)} favorite={favorites.has(s.id)} onFavorite={()=>toggleFavorite(s.id)} onPress={()=>startStory(s.id)} waits={waits(s)} badge={waits(s)?<PlanBadge/>:<OfflineBadge story={s} offline={offline}/>}/>;
  const resetLibrary=(all=false)=>{setShortOnly(false);setSearch('');setFilter(all||!reader.groupShelf?'All':reader.level);setShelf('All');setGenre('All');setRegion('Everywhere');setBookGrade('All');setTopic('All');setLibraryPage(0);};
  const openCollection=(value:string)=>{resetLibrary();setRegion(value);setFiltersOpen(false);navigate('library');};
  const filteredWords=savedWords.filter(w=>wordFilter==='All'||(wordFilter==='Known'?w.mastered:!w.mastered));

  // On a phone it sits beside the count, so the first titles are in full view above the tabs.
  const surpriseMe=visibleStories.length>0&&<Chip tight={compact} label="Surprise me" onPress={()=>{const ready=visibleStories.filter(s=>!waits(s)),unread=ready.filter(s=>!completed.has(s.id));const pool=unread.length?unread:ready.length?ready:visibleStories;startStory(pool[Math.floor(Math.random()*pool.length)].id)}}/>;
  const suggested=practiceActivities.find(a=>a.id===plan.practiceActivity);
  const goalFraction=todaySeconds/(reader.goal*60);
  const pageTitle={fontSize:compact?32:44,lineHeight:compact?39:52} as const;
  const collectionTints=[{bg:C.mint,ink:C.greenDark},{bg:C.sunTint,ink:C.sunInk},{bg:C.skyTint,ink:C.skyInk}];

  const wordmark=(size:number,mark=false)=><View style={[styles.row,{gap:9}]}>
    <SproutLogo size={size}/>
    {!mark&&<Text style={{fontFamily:F.display,fontWeight:'600',fontSize:size*.9,lineHeight:size*1.12,color:C.greenDark}}>sprout</Text>}
  </View>;

  const nav=(bottom=false)=><View style={bottom
    ?{flexDirection:'row',gap:2,alignSelf:'center',width:Math.min(width-24,520),marginTop:2,marginBottom:8,padding:6,backgroundColor:C.white,borderRadius:R.xl,borderWidth:1,borderColor:C.line,boxShadow:shadow.card}
    :{gap:6,paddingHorizontal:14}}>{tabs.map(t=>{
    const active=tab===t.id||(bottom&&tab==='words'&&t.id==='practice');
    return <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{selected:active}} onPress={()=>navigate(t.id)}
      style={({pressed})=>bottom
        ?{flex:1,alignItems:'center',justifyContent:'center',gap:2,minHeight:56,borderRadius:22,backgroundColor:active?C.mint:'transparent',opacity:pressed?.7:1}
        :{flexDirection:'row',alignItems:'center',gap:12,minHeight:50,paddingHorizontal:14,borderRadius:R.md,backgroundColor:active?C.mint:'transparent',opacity:pressed?.7:1}}>
      <Icon name={t.icon} color={active?C.green:C.muted} fill={active?C.mintDeep:'none'} weight={active?2.4:2.1} size={bottom?24:22}/>
      <Text maxFontSizeMultiplier={bottom?1.3:undefined} style={{fontFamily:F.ui,fontSize:bottom?13:16,lineHeight:bottom?17:22,fontWeight:active?'800':'700',color:active?C.greenDark:C.muted}}>{t.label}</Text>
    </Pressable>;
  })}</View>;

  const dailyRhythm=<View style={[styles.card,{padding:20,gap:16,flex:splitHero?1:undefined,justifyContent:'space-between'}]}>
    <View style={[styles.row,{gap:16}]}>
      <ProgressRing size={compact?76:84} fraction={goalFraction} value={minutesLabel(todaySeconds)} label="min"/>
      <View style={{flex:1,gap:3}}>
        <Text style={{fontFamily:F.display,fontSize:20,lineHeight:26,color:C.ink}}>{goalFraction>=1?'Goal reached!':'Reading today'}</Text>
        <Text style={styles.small}>Goal of {reader.goal} minutes in finished stories.</Text>
      </View>
    </View>
    <ReadingWeek days={days} sessions={sessions}/>
    <View style={[styles.between,{gap:10,borderTopWidth:1,borderColor:C.line,paddingTop:8}]}>
      <View style={[styles.row,{gap:9,flex:1}]}>
        <View style={{width:30,height:30,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:C.mint}}><Icon name="leaf" size={16} color={C.green} weight={2.4}/></View>
        <Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,fontWeight:'700',color:C.ink,flex:1}}>Read at your pace</Text>
      </View>
      <TextLink arrow label="See progress" onPress={()=>navigate('progress')}/>
    </View>
  </View>;

  const practiceCard=<Pressable accessibilityRole="button" accessibilityLabel={'A little practice. '+(suggested?.title??'A little practice')+'. '+(suggested?.subtitle??'')+' Five questions, at your pace. Start a practice'} onPress={()=>openPractice(plan.practiceActivity as PracticeActivity)}
    style={({pressed})=>({padding:20,gap:11,borderRadius:R.lg,backgroundColor:C.sunTint,borderWidth:1,borderColor:'#F4DC9C',opacity:pressed?.86:1,transform:[{scale:pressed?.99:1}]})}>
    <View style={[styles.row,{gap:13}]}>
      <View style={{width:48,height:48,borderRadius:R.md,backgroundColor:C.sun,alignItems:'center',justifyContent:'center'}}><Icon name="star" size={25} color={C.sunInk} fill={C.sunInk}/></View>
      <View style={{flex:1,gap:1}}><Label style={{color:C.sunInk}}>A LITTLE PRACTICE</Label><Heading style={{fontSize:22,lineHeight:28}}>{suggested?.title??'A little practice'}</Heading></View>
    </View>
    <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:22,color:C.sunInk}}>{suggested?.subtitle} Five questions, at your pace.</Text>
    <View style={[styles.row,{gap:5}]}><Text style={{fontFamily:F.display,fontSize:16,lineHeight:22,fontWeight:'600',color:C.sunInk}}>Start a practice</Text><Icon name="chevron-right" size={16} color={C.sunInk} weight={2.8}/></View>
  </Pressable>;

  const levelChips=<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
                  {(['All','Starting','Growing','Stretching'] as const).map(l=><Chip key={l} tight={compact} label={l==='All'?'All levels':l} dot={l==='All'?undefined:LEVEL[l].dot} selected={filter===l} onPress={()=>setFilter(l)}/>)}
                  <Chip tight={compact} label="100 words or fewer" selected={shortOnly} onPress={()=>setShortOnly(v=>!v)}/>
                  {!compact&&surpriseMe}
  </View>;
  if(!ready||!fontsSettled)return <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:18,backgroundColor:C.paper}}><SproutLogo size={56}/><ActivityIndicator color={C.green}/><Text style={styles.body}>Opening your reading room…</Text></View>;
  return <>
    {daily.screen==='done'?<RoutineDone star={<StarEarned stars={reader.stars}/>} growth={stats.growth} quiet={reader.quiet} saveError={!!saveError} explore={daily.pause}/>
    :daily.screen==='paper'?<PaperActivity lesson={daily.lesson} rate={settings.speechRate} timed={daily.controls.timeUp()} close={daily.pause} saveError={!!saveError}
      finish={()=>daily.finish(()=>setData(d=>addPaperStep(d,reader.id)))}/>
    :dailyWord||pathReader===reader.id?<WordPath key={reader.id}
      reader={dailyWord&&!reader.path?{...reader,path:daily.run.draft}:reader}
      history={practices} rate={settings.speechRate} saveError={!!saveError}
      daily={dailyWord?{...daily.controls,paused:covered,storyTitle:routineStory.title}:undefined}
      close={dailyWord?daily.pause:()=>setPathReader(null)}
      change={(draft,result)=>{
        if(result&&dailyWord)daily.completed('word');
        const entry=result?{...result,id:'lesson-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),readerId:reader.id}:null;
        setData(d=>({...d,readers:d.readers.map(r=>r.id===reader.id?{...r,path:draft}:r),
          ...(entry?{practices:[entry,...(d.practices??[])].slice(0,5000)}:{})}));
      }}/>
    :sightSet?<SightAloud key={sightSet.key} words={sightSet.words} owned={reader.stars?.words??[]} rate={settings.speechRate} saveError={!!saveError} close={()=>setSightSet(null)} more={sayWords}
      finish={()=>updateReader(reader.id,r=>({sightSets:addSightSet(r.sightSets,sightSet.words)}))}/>
    :wordsReader===reader.id?<PracticeWordsScreen key={reader.id} words={reader.practiceWords} stories={stories} rate={settings.speechRate} saveError={!!saveError}
      mark={(word,known)=>updateReader(reader.id,r=>({practiceWords:markWord(r.practiceWords,word,known)}))} close={()=>setWordsReader(null)}/>
    :story?<ReaderScreen quiet={reader.quiet} withMe={aloud&&listensOnDevice()} online={aloud&&!listensOnDevice()}
      onPracticeWords={(page,words)=>{if(!wiped.current)updateReader(reader.id,r=>({practiceWords:collectWords(r.practiceWords,words,{storyId:story.id,page})}));}} key={story.id+':'+reader.id} story={story} readerId={reader.id} settings={settings} saveError={!!saveError} onComfortChange={updateComfort}
      initialPage={bookmark?.storyId===story.id?bookmark.page:0}
      initialSentence={bookmark?.storyId===story.id?bookmark.sentence:0}
      initialSeconds={bookmark?.storyId===story.id?bookmark.seconds??0:0}
      paused={covered} daily={dailyStory?daily.controls:undefined}
      onExit={dailyStory?daily.pause:()=>{setStoryId(null);setTab(readerReturnTab);}}
      onBookmark={saveBookmark} onFinish={onFinish} onWord={(word,s,curated,sentence)=>setWordModal({word,story:s,curated,sentence})} onKeep={(token,sentence)=>bankWord(token,sentence,story)} onUnkeep={forgetWord} onParent={openParent} onAskToListen={()=>setParentGate('listening')} star={<StarEarned stars={reader.stars}/>}/>
    :!welcomed?<WelcomeScreen quiet={reader.quiet} storageWarning={saveError === BROWSER_WARNING} onStart={()=>setWelcomed(true)} onParent={openParent} onPlan={family.selling&&family.active===false?openPlan:undefined}/>
    :<View style={{flex:1,flexDirection:'row',backgroundColor:C.paper}}>
      {desktop&&!immersive&&<View style={{width:224,backgroundColor:C.white,borderRightWidth:1,borderColor:C.line}}><ScrollView contentContainerStyle={{flexGrow:1,paddingTop:30}} showsVerticalScrollIndicator={false}>
        <View style={{paddingHorizontal:24,marginBottom:34}}>{wordmark(36)}</View>
        {nav()}
        <View style={{marginTop:22,paddingHorizontal:14,paddingTop:20,borderTopWidth:1,borderColor:C.line,gap:4}}>
          <Label style={{color:C.muted,paddingHorizontal:14,marginBottom:4}}>YOUR COLLECTION</Label>
          <Pressable accessibilityRole="button" accessibilityLabel="Open saved words" onPress={()=>navigate('words')} style={({pressed})=>({flexDirection:'row',gap:11,alignItems:'center',minHeight:46,paddingHorizontal:14,borderRadius:R.md,backgroundColor:tab==='words'?C.mint:'transparent',opacity:pressed?.6:1})}><Icon name="leaf" size={19} color={tab==='words'?C.green:C.muted}/><Text style={{fontFamily:F.ui,fontSize:15,lineHeight:21,fontWeight:tab==='words'?'800':'700',color:tab==='words'?C.greenDark:C.muted,flex:1}}>Saved words</Text><Text style={{fontFamily:F.ui,fontSize:13,fontWeight:'700',color:C.muted}}>{savedWords.length}</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open favorite stories" onPress={()=>{resetLibrary();setShelf('Favorites');navigate('library');}} style={({pressed})=>({flexDirection:'row',gap:11,alignItems:'center',minHeight:46,paddingHorizontal:14,borderRadius:R.md,opacity:pressed?.6:1})}><Icon name="heart" size={19} color={C.muted}/><Text style={{fontFamily:F.ui,fontSize:15,lineHeight:21,fontWeight:'700',color:C.muted,flex:1}}>Favorite stories</Text><Text style={{fontFamily:F.ui,fontSize:13,fontWeight:'700',color:C.muted}}>{favorites.size}</Text></Pressable>
        </View>
        <View style={{flex:1,minHeight:20}}/>
        <View style={{marginHorizontal:14,marginBottom:14,padding:16,borderRadius:R.lg,backgroundColor:C.paper,alignItems:'center',gap:8}}>
          <TrioBadge size={76}/>
          <Text style={{fontFamily:F.display,fontSize:18,lineHeight:24,color:C.ink,textAlign:'center'}}>A world in every story.</Text>
          <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:19,color:C.muted,textAlign:'center'}}>Made for curious minds.</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="For grown-ups. Open grown-up area" onPress={openParent} style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:11,paddingHorizontal:28,minHeight:60,borderTopWidth:1,borderColor:C.line,opacity:pressed?.6:1})}><Icon name="parent" size={20} color={C.muted}/><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'700',color:C.muted}}>For grown-ups</Text></Pressable>
      </ScrollView></View>}
      <View style={{flex:1,minWidth:0}}>
        {!immersive&&<View style={[styles.between,{minHeight:desktop?76:64,paddingHorizontal:horizontalPadding,gap:16,backgroundColor:C.paper}]}>
          {desktop?<View style={[styles.row,{gap:9}]}><Text style={{fontFamily:F.ui,fontSize:14,color:C.muted}}>Your reading room</Text><Icon name="chevron-right" size={13} color={C.lineDark} weight={2.6}/><Text style={{fontFamily:F.ui,fontSize:14,color:C.ink,fontWeight:'800'}}>{titleFor(tab)}</Text></View>
            :wordmark(32,width<370||fontScale>1.15)}
          <ViewSwitch name={reader.name} open={grownUp.state==='open'} onSwitch={openParent}/>
        </View>}
        {tab==='practice'?<PracticeScreen pathCard={<View style={{gap:12}}><PathCard reader={reader} history={practices} open={()=>setPathReader(reader.id)}/><PracticeWordsCard words={reader.practiceWords} open={()=>setWordsReader(reader.id)}/>{aloud&&<SightAloudCard sets={reader.sightSets} open={sayWords}/>}</View>} initialWorkshop={workshop} words={savedWords} quiet={reader.quiet} spanish={reader.spanish} key={reader.id} history={practices} embedded level={reader.level} speechRate={settings.speechRate} initialActivity={initialActivity} onComplete={savePractice} onClose={()=>navigate('home')} onWords={()=>navigate('words')} savedWordCount={savedWords.length} onActivityChange={handlePracticeActivityChange}/>
        :<ScrollView key={tab+':'+reader.id+':'+(tab==='library'?safePage:0)} contentContainerStyle={{paddingHorizontal:horizontalPadding,paddingTop:compact?6:14,paddingBottom:40}} keyboardShouldPersistTaps="handled">
          <View onLayout={e=>setMeasuredWidth(e.nativeEvent.layout.width)} style={{width:'100%',maxWidth:1240,alignSelf:'center',gap:compact?22:30}}>
            {saveError&&<Pressable accessibilityRole="button" onPress={openParent} style={{backgroundColor:C.coralTint,padding:16,borderRadius:R.md}}><Text style={{fontFamily:F.ui,fontSize:14,lineHeight:22,fontWeight:'700',color:C.coralInk}}>{saveError} Open the grown-up area for details.</Text></Pressable>}

            {tab==='home'&&<>
              {planCard}
              <RoutineCard rate={settings.speechRate} hush={covered} name={reader.name} width={contentWidth} run={daily.run} lesson={daily.lesson}
                storyTitle={routineStory.title} resume={daily.resume} open={daily.open} stars={<StarBalance stars={reader.stars} onPress={()=>navigate('progress')}/>}/>
              <View style={{flexDirection:splitHero?'row':'column',gap:splitHero?28:18,alignItems:'stretch'}}>
                <View style={{width:heroWidth,gap:6}}>
                  <FeaturedStory story={continueStory} width={heroWidth} resumePage={hasBookmark?Math.min(bookmark!.page+1,continueStory.paragraphs.length):undefined} onRead={()=>startStory(continueStory.id)} favorite={favorites.has(continueStory.id)} onFavorite={()=>toggleFavorite(continueStory.id)}/>
                  <View style={{paddingHorizontal:4,gap:4}}>
                    <LevelMeta story={continueStory}/><BookLabels story={continueStory}/>
                    <Text style={{fontFamily:F.ui,fontSize:15,lineHeight:22,color:C.ink}}>{hasBookmark?'This is the story you last left open.':nextBook?.reason}</Text>
                    {plan.readyToExploreNextBand&&<TextLink arrow label="Explore reading groups with a grown-up" onPress={openParent}/>}
                  </View>
                </View>
                {splitHero&&<View style={{width:310,gap:20}}>{dailyRhythm}</View>}
              </View>
              {hasBookmark&&nextBook&&<RecommendedBook story={nextBook.story} reason={nextBook.reason} onStart={()=>startStory(nextBook.story.id)}/>}
              {reader.level==='Starting'&&<View style={{...styles.between,backgroundColor:C.mint,gap:12,padding:16,borderRadius:R.lg,flexWrap:'wrap'}}>
                <View style={{flex:1,minWidth:146,gap:4}}><Label>FIRST STEPS</Label><Heading style={{fontSize:21,lineHeight:26}}>Little books</Heading><Body style={{color:C.greenDark}}>Build a word and read a tiny tale.</Body></View>
                <Button small label="Try a word" onPress={()=>openWorkshop('blend')}/>
              </View>}
              {!sessions.length&&!practices.length&&<TextLink label="Grown-ups · Find a starting level" onPress={openParent}/>}
              {!splitHero&&dailyRhythm}
              <View style={{gap:16}}>
                <SectionHeading title="Explore the reading lands" detail="Three lands. One just right for you."/>
                <View style={{flexDirection:contentWidth>=850?'row':'column',gap:compact?14:20}}>
                  {(['Starting','Growing','Stretching'] as Level[]).map(level=>{
                    const cover=stories.find(s=>s.level===level);
                    return <View key={level} style={{flex:contentWidth>=850?1:undefined}}><LevelLandCard level={level} count={stories.filter(s=>s.level===level).length} coverId={cover?.id} onPress={()=>{resetLibrary();navigate('library');setFilter(level);}}/></View>;
                  })}
                </View>
              </View>
              {!reader.quiet&&<Garden compact stats={stats} open={()=>navigate('progress')}/>}
              <View style={{gap:16}}><SectionHeading title="More for you" detail={'More stories in '+reader.level+'.'} action="Browse all" onAction={()=>{resetLibrary();navigate('library');}}/><View style={{flexDirection:'row',flexWrap:'wrap',columnGap:gap,rowGap:24}}>{homeStories.map(s=>renderBook(s,homeBookWidth))}</View></View>
              <View style={{gap:16}}><SectionHeading title="A world of stories" detail="Different places. So much to discover."/>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:14,paddingBottom:6}}>{collections.map((collection,index)=>{
                  const tint=collectionTints[index%collectionTints.length];const count=stories.filter(s=>s.region===collection.region).length;
                  return <Pressable key={collection.region} accessibilityRole="button" accessibilityLabel={collection.title+'. '+collection.detail+(count>0?' '+count+(count===1?' story':' stories'):'')+'. Explore'} onPress={()=>openCollection(collection.region)}
                    style={({pressed})=>({width:compact?284:Math.max(290,(contentWidth-28)/3),minHeight:128,flexDirection:'row',alignItems:'center',gap:14,padding:12,borderRadius:R.lg,backgroundColor:tint.bg,opacity:pressed?.85:1,transform:[{scale:pressed?.99:1}]})}>
                    <View style={{width:92,height:104,borderRadius:R.md,overflow:'hidden',backgroundColor:C.white}}><StoryArt id={collection.cover} width={92} height={104}/></View>
                    <View style={{flex:1,gap:4}}><Text style={{fontFamily:F.display,fontSize:19,lineHeight:24,color:C.ink}}>{collection.title}</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:19,color:tint.ink}}>{collection.detail}</Text>{count>0&&<Text style={{fontFamily:F.ui,fontSize:13,lineHeight:19,fontWeight:'800',color:tint.ink}}>{count} {count===1?'story':'stories'}</Text>}</View>
                  </Pressable>;
                })}</ScrollView>
              </View>
              {practiceCard}
            </>}

            {tab==='library'&&<>
              <View style={[styles.between,{gap:8,flexWrap:'wrap'}]}><Heading style={pageTitle}>Library</Heading>
              <Button secondary small label="Little books" icon="book" onPress={()=>openWorkshop('blend')}/></View>
              {planCard}
              <View style={{gap:compact&&width>=380?8:16}}>
                <View style={[styles.row,{gap:10,backgroundColor:C.white,borderWidth:1.5,borderColor:C.line,borderRadius:R.lg,paddingLeft:16,paddingRight:6,minHeight:56}]}>
                  <Icon name="search" size={21} color={C.muted} weight={2.3}/><TextInput accessibilityLabel="Search stories" placeholder="Story, topic or place" placeholderTextColor={C.muted} value={search} onChangeText={setSearch} style={{flex:1,minWidth:0,fontFamily:F.ui,fontSize:16,color:C.ink,paddingVertical:15}}/>
                  {search!==''&&<IconButton name="close" label="Clear story search" onPress={()=>setSearch('')} style={{width:44,height:44,borderWidth:0,backgroundColor:'transparent'}}/>}
                  <Pressable accessibilityRole="button" accessibilityLabel="Filter stories" accessibilityState={{expanded:filtersOpen}} onPress={()=>setFiltersOpen(x=>!x)} style={({pressed})=>({width:44,height:44,alignItems:'center',justifyContent:'center',borderRadius:14,backgroundColor:filtersOpen?C.green:C.mint,opacity:pressed?.7:1})}><Icon name="filter" size={21} color={filtersOpen?C.white:C.greenDark} weight={2.3}/></Pressable>
                </View>
                <ShelfTabs items={shelves.map(id=>({id,label:id}))} value={shelf} onChange={setShelf}/>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,alignItems:'center'}}>
                  <Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'800',color:C.ink}}>Grade</Text>
                  {(['All',...allGrades] as const).map(g=><Chip key={g} tight label={g==='All'?'All':g} accessibilityLabel={g==='All'?'All grades':shortGrade(g)} selected={bookGrade===g} onPress={()=>setBookGrade(g)}/>)}
                </ScrollView>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,alignItems:'center'}}>
                  <Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'800',color:C.ink}}>Topic</Text>
                  {(['All',...topicOrder.filter(name=>stories.some(s=>topicOf(s)===name))] as const).map(name=><Chip key={name} tight label={name} accessibilityLabel={name==='All'?'All topics':name} selected={topic===name} onPress={()=>setTopic(name)}/>)}
                </ScrollView>
                {!compact&&levelChips}
                {filtersOpen&&<View style={[styles.card,{gap:17,padding:18}]}>
                  {compact&&<View style={{gap:10}}><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'800',color:C.ink}}>Reading group</Text>{levelChips}</View>}
                  <View style={{gap:10}}><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'800',color:C.ink}}>Kind of story</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(['All','Fiction','Nonfiction'] as const).map(x=><Chip key={x} label={x==='All'?'All kinds':x} selected={genre===x} onPress={()=>setGenre(x)}/>)}</View></View>
                  <View style={{gap:10}}><Text style={{fontFamily:F.ui,fontSize:14,fontWeight:'800',color:C.ink}}>Explore a place</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{['Everywhere',...new Set(stories.map(s=>s.region).filter((x):x is string=>!!x))].map(x=><Chip key={x} label={x} selected={region===x} onPress={()=>setRegion(x)}/>)}</View></View>
                </View>}
                <View style={[styles.between,{gap:12}]}><Text accessibilityLiveRegion="polite" style={[styles.small,{flex:1,fontWeight:'700'}]}>{visibleStories.length} {visibleStories.length===1?'story':'stories'}{region!=='Everywhere'?' · '+region:''}{genre!=='All'?' · '+genre:''}</Text>{(filtering||shelf!=='All')&&<TextLink label="Reset filters" onPress={()=>resetLibrary(true)}/>}{compact&&surpriseMe}</View>
              </View>
              <OfflineNotice offline={offline}/>
              {visibleStories.length===0?<Empty {...emptyShelf[filtering?'All':shelf]}><Button secondary label="Show all stories" onPress={()=>resetLibrary(true)}/></Empty>
                :<View style={{gap:26}}>{pageTopics.map(group=><View key={group.name} style={{gap:14}}>{!!group.name&&<Heading style={{fontSize:22,lineHeight:28}}>{group.name}</Heading>}<View style={{flexDirection:'row',flexWrap:'wrap',columnGap:gap,rowGap:26}}>{group.books.map(s=>renderBook(s,bookWidth))}</View></View>)}</View>}
              {visibleStories.length>12&&<View style={{gap:12,paddingTop:8}}>
                <Text style={[styles.small,{textAlign:'center',fontWeight:'700'}]}>Page {safePage+1} of {pageCount}</Text>
                <View style={{flexDirection:'row',gap:12,justifyContent:'center'}}><Button secondary style={{flex:1,maxWidth:230}} label="Previous" accessibilityLabel="Previous stories" icon="chevron-left" disabled={safePage===0} onPress={()=>setLibraryPage(safePage-1)}/><Button secondary style={{flex:1,maxWidth:230}} label="Next" accessibilityLabel="Next stories" trailingIcon="chevron-right" disabled={safePage===pageCount-1} onPress={()=>setLibraryPage(safePage+1)}/></View>
              </View>}
            </>}

            {tab==='words'&&<>
              <View style={{gap:6}}>
                <Pressable accessibilityRole="button" accessibilityLabel="Back to Practice" onPress={()=>navigate('practice')} style={({pressed})=>({flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:5,minHeight:44,paddingRight:10,opacity:pressed?.6:1})}><Icon name="chevron-left" size={16} color={C.green} weight={2.8}/><Text style={{fontFamily:F.ui,fontSize:15,lineHeight:21,fontWeight:'700',color:C.green}}>Back to Practice</Text></Pressable>
                <Heading style={pageTitle}>Saved words</Heading><Body>Hold any word in a story to keep it here with its sentence.</Body>
              </View>
              <View style={{flexDirection:'row',gap:12}}><Stat tone="mint" value={savedWords.length} label="Words collected" icon="leaf"/><Stat tone="sun" value={savedWords.filter(w=>w.mastered).length} label="Words you know" icon="check"/></View>
              {savedWords.length>1&&savedWords.some(w=>!w.mastered)&&<Button label="Quiz me on my words" onPress={()=>openWorkshop('review')}/>}
              {savedWords.length>0&&<><ShelfTabs items={[{id:'All',label:'All words'},{id:'Learning',label:'Learning'},{id:'Known',label:'Known'}]} value={wordFilter} onChange={setWordFilter}/>
                <View style={{flexDirection:'row',flexWrap:'wrap',gap:contentWidth>=750?24:14}}>{filteredWords.map(w=>{const from=stories.find(x=>x.id===w.storyId);
                  return <WordCard key={w.word} item={w} title={from?.title??'A family story'} style={{width:wordWidth}} hear={()=>setWordModal({word:w,story:from??stories[0],curated:!w.own,sentence:w.sentence})} remove={()=>forgetWord(w.word)}
                    known={()=>setData(d=>({...d,words:d.words.map(x=>x.readerId===reader.id&&x.word===w.word?{...x,mastered:!x.mastered}:x)}))}/>;})}</View>
                {filteredWords.length===0&&<Empty title={wordFilter==='Known'?'A little practice goes a long way.':'You know your saved words.'} text={wordFilter==='Known'?'When a word feels familiar, mark it as a word you know.':'Find more words in a story, or revisit a favorite.'}/>}
              </>}
              {savedWords.length===0&&<Empty title="Your collection begins with a word." text="Press and hold any word while reading to save it here. You can also start with one below."/>}
              <View style={{gap:14}}><SectionHeading title="A few words to discover"/><View style={{flexDirection:'row',gap:10,flexWrap:'wrap'}}>{recommended.vocabulary.map(w=><Button key={w.word} secondary label={w.word} icon="volume" onPress={()=>setWordModal({word:w,story:recommended,curated:true})}/>)}</View></View>
            </>}

            {tab==='progress'&&<>
              <View style={[styles.between,{gap:14}]}>
                <View style={{gap:5,flex:1}}><Label>YOUR READING JOURNEY</Label><Heading style={pageTitle}>Look at you grow.</Heading><Body>Every finished story becomes part of your story.</Body></View>
                {!compact&&<BuddyBadge size={84} tint={C.mint}/>}
              </View>
              <StarCard stars={reader.stars}/>
              {!reader.quiet&&<Garden stats={stats} open={()=>openPractice()}/>}
              <View style={{flexDirection:'row',gap:compact?10:16}}>
                <Stat tone="mint" value={completed.size} label="Stories explored" icon="book"/><Stat tone="sky" value={minutesLabel(totalSeconds)} label="Reading minutes" icon="clock"/><Stat tone="sun" value={streak} label="Day streak" icon="leaf"/>
              </View>
              <View style={{flexDirection:contentWidth>=800?'row':'column',gap:compact?18:24}}>
                <View style={[styles.card,{flex:contentWidth>=800?1:undefined,padding:compact?18:26,gap:18}]}>
                  <SectionHeading title="Your reading week" detail="Minutes read in the last seven days"/>
                  <View style={{flexDirection:'row',alignItems:'flex-end',gap:compact?6:16}}>{days.map((d,index)=>{
                    const seconds=sessions.filter(s=>localDateKey(new Date(s.completedAt))===localDateKey(d)).reduce((n,s)=>n+s.seconds,0);
                    const max=Math.max(reader.goal*60,...days.map(day=>sessions.filter(s=>localDateKey(new Date(s.completedAt))===localDateKey(day)).reduce((n,s)=>n+s.seconds,0)));
                    const isToday=index===days.length-1;
                    return <View key={localDateKey(d)} accessible accessibilityLabel={d.toLocaleDateString()+', '+readingTime(seconds)} style={{flex:1,alignItems:'center',gap:7}}>
                      <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:'800',color:seconds>0?C.greenDark:C.muted}}>{minutesLabel(seconds)}</Text>
                      <View style={{width:'100%',maxWidth:46,height:116,borderRadius:R.sm,backgroundColor:C.sand,justifyContent:'flex-end',overflow:'hidden'}}>
                        {seconds>0&&<View style={{height:Math.max(12,seconds/max*116),backgroundColor:C.green,borderRadius:R.sm}}/>}
                      </View>
                      <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,fontWeight:isToday?'800':'600',color:isToday?C.green:C.muted}}>{d.toLocaleDateString(undefined,{weekday:'short'}).slice(0,3)}</Text>
                    </View>;
                  })}</View>
                  <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:20,color:C.muted}}>Time in finished story lessons, grouped by finish date. Read at your own pace.</Text>
                </View>
                <View style={{width:contentWidth>=800?290:'100%',gap:8,backgroundColor:C.greenDark,borderRadius:R.lg,padding:24,justifyContent:'center'}}>
                  <Label style={{color:C.mintDeep}}>THIS WEEK</Label>
                  <View style={{flexDirection:'row',alignItems:'flex-end',gap:12,flexWrap:'wrap'}}><Text style={{fontFamily:F.display,fontSize:64,lineHeight:68,fontWeight:'600',color:C.sun}}>{weekly.thisWeek.lessons}</Text><Heading style={{fontSize:24,lineHeight:30,color:C.white,paddingBottom:9}}>{weekly.thisWeek.lessons===1?'story finished':'stories finished'}</Heading></View>
                  <Body style={{color:'#E3F2E8'}}>{weekly.thisWeek.lessons===0?'Your next story is a lovely place to start.':weekly.change.lessons>0?weekly.change.lessons+' more than the previous week.':'You’re finding your own reading rhythm.'}</Body>
                  <View style={{borderTopWidth:1,borderColor:'#2F7556',paddingTop:14,marginTop:8,gap:8}}>
                    <View style={[styles.row,{gap:9}]}><Icon name="clock" size={16} color={C.mintDeep} weight={2.4}/><Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,fontWeight:'700',color:C.white,flex:1}}>{weekly.thisWeek.daysPracticed} {weekly.thisWeek.daysPracticed===1?'day':'days'} with a finished story</Text></View>
                    <View style={[styles.row,{gap:9}]}><Icon name="star" size={16} color={C.mintDeep} weight={2.4}/><Text style={{fontFamily:F.ui,fontSize:14,lineHeight:20,fontWeight:'700',color:C.white,flex:1}}>{practices.length} skill {practices.length===1?'activity':'activities'} completed in total</Text></View>
                  </View>
                </View>
              </View>
              <View style={{gap:16}}><SectionHeading title="Moments to remember"/>
                <View style={{flexDirection:'row',flexWrap:'wrap',gap:compact?12:16}}>{[
                  {title:'Your first story',detail:'Finish one story',earned:sessions.length>=1,icon:'book'},
                  {title:'Word collector',detail:'Save four words',earned:savedWords.length>=4,icon:'leaf'},
                  {title:'Finding your rhythm',detail:'Read three days in a row',earned:streak>=3,icon:'star'},
                  {title:'A curious mind',detail:'Finish three skill activities',earned:practices.length>=3,icon:'play'},
                ].map(b=>{
                  const perRow=contentWidth>=760?4:2;const badgeGap=compact?12:16;
                  return <View key={b.title} accessible accessibilityLabel={b.title+'. '+b.detail+'. '+(b.earned?'Earned':'Not earned yet')} style={{width:(contentWidth-badgeGap*(perRow-1))/perRow,alignItems:'center',gap:8,paddingVertical:18,paddingHorizontal:12,borderRadius:R.lg,backgroundColor:b.earned?C.sunTint:C.white,borderWidth:1,borderColor:b.earned?'#F4DC9C':C.line}}>
                    <View style={{width:58,height:58,borderRadius:29,backgroundColor:b.earned?C.sun:C.sand,alignItems:'center',justifyContent:'center',borderBottomWidth:b.earned?4:0,borderBottomColor:C.sunDark}}><Icon name={b.earned?b.icon:'lock'} color={b.earned?C.sunInk:C.muted} size={25} weight={2.3}/></View>
                    <Text style={{fontFamily:F.display,fontSize:17,lineHeight:22,color:C.ink,textAlign:'center'}}>{b.title}</Text>
                    <Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,color:b.earned?C.sunInk:C.muted,textAlign:'center'}}>{b.earned?'Earned':b.detail}</Text>
                  </View>;
                })}</View>
              </View>
              {sessions.length===0?<Empty title="A new chapter starts here." text="Finish a story and its questions to begin your reading history."><Button label="Choose a story" icon="book" onPress={()=>navigate('library')}/></Empty>
              :<View style={{gap:12}}><SectionHeading title="Your reading history" detail={totalCorrect+' of '+totalQuestions+' story questions answered correctly'}/>
                {sessions.slice(0,10).map(s=>{
                  const historyStory=stories.find(b=>b.id===s.storyId);
                  return <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={'Revisit '+(historyStory?.title??'completed story')} disabled={!historyStory} onPress={()=>historyStory&&startStory(historyStory.id)} style={({pressed})=>([styles.card,{flexDirection:'row',alignItems:'center',gap:14,padding:10,paddingRight:16,opacity:pressed?.75:1}])}>
                    <View style={{width:66,height:66,borderRadius:R.md,overflow:'hidden',backgroundColor:C.sand}}><StoryArt id={historyStory?.id??''} width={66} height={66}/></View>
                    <View style={{flex:1,gap:3}}><Text style={{fontFamily:F.display,fontSize:18,lineHeight:23,color:C.ink}}>{historyStory?.title??'Completed story'}</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:18,color:C.muted}}>{new Date(s.completedAt).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · {readingTime(s.seconds)}</Text></View>
                    <View style={{alignItems:'center',paddingHorizontal:12,paddingVertical:6,borderRadius:R.sm+2,backgroundColor:s.correct===s.total?C.sunTint:C.mint}}><Text style={{fontFamily:F.display,fontSize:18,lineHeight:23,fontWeight:'600',color:s.correct===s.total?C.sunInk:C.greenDark}}>{s.correct}/{s.total}</Text><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:17,fontWeight:'700',color:s.correct===s.total?C.sunInk:C.greenDark}}>questions</Text></View>
                  </Pressable>;
                })}
                <TextLink arrow label="Open reports for grown-ups" onPress={openParent}/>
              </View>}
            </>}
            <View style={{paddingTop:6,flexDirection:'row',alignItems:'center',gap:8,justifyContent:'center'}}><Icon name="leaf" size={14} color={C.lineDark} weight={2.4}/><Text style={{fontFamily:F.ui,fontSize:13,lineHeight:20,color:C.muted,textAlign:'center'}}>A little reading. A world of possibility.</Text></View>
          </View>
        </ScrollView>}
        {!desktop&&!immersive&&nav(true)}
      </View>
    </View>}
    {parentOpen&&<ParentPanel edge={horizontalPadding} askPin={!grownUp.pin} toReader={()=>sendGrownUp('to-reader')} offline={offline} data={data} setData={setData} close={()=>sendGrownUp('lock')} reset={()=>{void offline.removeAll();wiped.current=true;daily.reset();setStoryId(null);setWordModal(null);resetData();}} saveError={saveError} stories={stories} open={open} family={family} onAddStory={()=>setCustomEditorOpen(true)}/>}
    {parentGate==='listening'&&<ParentGate intro={onlineIntro} confirm={onlineApproval} lock={data.parentLock} onCancel={()=>setParentGate(null)} onUnlock={()=>allowOnlineListening()} onSetup={allowOnlineListening}/>}
    {parentGate==='settings'&&<ParentGate open={canSwitch(grownUp,Date.now())} lock={data.parentLock} onCancel={()=>setParentGate(null)} onSwitch={()=>{setParentGate(null);enterParent();}} onUnlock={()=>{setParentGate(null);sendGrownUp('pin');}} onSetup={lock=>{setData(d=>({...d,parentLock:lock}));setParentGate(null);sendGrownUp('pin');}}/>}
    {planDoor&&<PlanDoor plan={family} total={storyCatalog.length} story={wanted??undefined} close={()=>{
      setPlanDoor(false);setWanted(null);
      // A story that waited opens as soon as the plan is on.
      if(wanted&&!waits(wanted))startStory(wanted.id);
    }}/>}
    {customEditorOpen&&<CustomStoryEditor onClose={()=>setCustomEditorOpen(false)} onSave={newStory=>{setData(d=>({...d,customStories:[...(d.customStories??[]),newStory].slice(-100)}));setStoryId(null);setStoryReaderId(null);resetLibrary(true);setTab('library');}}/>}
    {wordModal&&<WordSheet storyId={wordModal.story.id} word={wordModal.word} settings={settings} saveError={!!saveError} curated={wordModal.curated} saved={savedWords.some(w=>normalize(w.word)===normalize(wordModal.word.word))} rate={settings.speechRate} onSave={()=>bankWord(wordModal.word.word,wordModal.sentence,wordModal.story)} onClose={()=>setWordModal(null)}/>}
  </>;
}
export default function App(){
  const [loaded,error]=useFonts(fontFiles);
  const [waited,setWaited]=useState(false);
  // The first settled answer is kept, so a slow font download cannot restyle a story that is already open.
  const fonts=useRef<null|'custom'|'system'>(null);
  useEffect(()=>{const timer=setTimeout(()=>setWaited(true),4000);return()=>clearTimeout(timer);},[]);
  if(fonts.current===null&&(loaded||error||waited))fonts.current=loaded?'custom':'system';
  fontState.loaded=fonts.current==='custom';
  return <SafeAreaProvider><StatusBar style="dark"/><SafeAreaView edges={['top','bottom']} style={{flex:1,backgroundColor:C.paper}}><AppContent fontsSettled={fonts.current!==null}/></SafeAreaView></SafeAreaProvider>;
}
