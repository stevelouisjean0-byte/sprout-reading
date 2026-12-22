// A small illustrated alphabet. Paths use the same 120 by 112 canvas so the
// pictures stay aligned and legible at phone and tablet sizes.
export type Shape = { d: string; fill: string; stroke: string; strokeWidth: number };
const ink = '#243C36', cream = '#FFF4CD', white = '#FFFEF8', gold = '#FFC746', orange = '#F18B38';
const red = '#E95542', pink = '#FC9A90', sky = '#76C5ED', blue = '#397FBA', lilac = '#B094DC';
const plum = '#7953A3', green = '#55AF63', dark = '#187556', bark = '#97502E', tan = '#EAB57C';
const shape = (d:string, fill:string, stroke=ink, strokeWidth=2.7):Shape => ({d, fill, stroke, strokeWidth});
const line = (d:string, color=ink, weight=2.6) => shape(d,'none',color,weight);
const tint = (d:string, color:string) => shape(d,color,'none',0);
const oval = (x:number,y:number,w:number,h:number,fill:string,stroke=ink,weight=2.7) =>
  shape(`M${x-w} ${y} a${w} ${h} 0 1 0 ${2*w} 0 a${w} ${h} 0 1 0 ${-2*w} 0`,fill,stroke,weight);
const dot = (x:number,y:number,r:number,color=ink) => oval(x,y,r,r,color,'none',0);
const shine = (x:number,y:number) => [dot(x,y,3.6),dot(x+1,y-1.4,1.15,white)];
const smile = (x:number,y:number,gap:number) => [
  ...shine(x-gap,y), ...shine(x+gap,y),
  line(`M${x-4} ${y+5} q4 5 8 0`,ink,2.2),
  oval(x-gap-4,y+7,4,2.5,pink,'none'),oval(x+gap+4,y+7,4,2.5,pink,'none'),
];
const leaf = [line('M60 39 Q63 25 54 16',bark,5),shape('M60 31 Q62 11 85 15 Q80 33 60 31Z',green),line('M62 29 L75 21',dark,2)];
const whiskers = [line('M36 65 L20 62 M36 70 L21 74 M84 65 L100 62 M84 70 L99 74',ink,2)];
const snout = [shape('M56 63 Q60 61 64 63 Q60 71 56 63Z',ink),line('M60 67 Q58 74 52 70 M60 67 Q62 74 68 70')];
export const letterArt: Record<string, Shape[]> = {
  apple: [
    shape('M60 37 C25 18 13 60 36 88 Q44 99 60 91 Q75 98 84 87 C107 53 91 19 60 37Z',red),
    tint('M36 78 Q57 94 76 77 Q88 68 92 53 Q94 72 82 87 Q75 96 60 89 Q43 96 36 78Z','#C83D37'),
    ...leaf,line('M36 54 Q37 45 46 44',cream,5),dot(34,61,2,cream),...smile(61,63,11),
  ],
  ball: [
    oval(60,57,38,38,white),tint('M25 66 Q65 105 95 47 Q103 78 70 92 Q36 101 25 66Z','#C1DCDB'),
    shape('M45 50 L59 40 L74 50 L69 67 L51 67Z',dark),
    shape('M44 24 Q60 16 74 23 L68 31 L51 31Z',ink),
    shape('M23 51 L31 43 L37 56 L28 68 L23 64Z',ink),
    shape('M96 49 L89 43 L82 55 L91 67 L97 62Z',ink),
    shape('M35 84 L40 74 L55 82 L55 94Z M66 94 L65 82 L80 74 L84 86Z',ink),
    line('M59 41 L59 30 M46 51 L36 56 M73 51 L84 55 M51 66 L43 77 M69 67 L78 76'),
  ],
  cat: [
    shape('M29 52 L26 23 Q26 15 36 21 L53 34 Q60 32 68 34 L87 20 Q95 14 94 26 L92 52 C110 102 11 102 29 52Z',orange),
    tint('M33 42 L32 26 L45 36Z M76 36 L88 26 L87 42Z',pink),
    tint('M45 75 Q60 53 75 75 Q72 88 60 88 Q43 87 45 75Z',cream),
    line('M51 37 L53 44 M60 35 L60 45 M69 37 L67 44',bark,3.5),
    ...shine(45,57),...shine(75,57),...snout,...whiskers,
  ],
  dog: [
    oval(60,57,33,34,tan),
    shape('M40 29 Q26 19 16 43 C4 75 35 80 36 54Z',bark),
    shape('M80 29 Q95 19 104 43 C115 74 85 80 84 54Z',bark),
    oval(74,53,11,14,bark,'none'),...shine(46,54),...shine(73,54),
    oval(60,71,17,13,cream,'none'),shape('M55 72 L65 72 Q67 95 58 91 Q53 90 55 72Z',pink),
    ...snout, line('M60 76 L60 81',red,1.8),
  ],
  elephant: [
    oval(31,53,22,28,sky),oval(89,53,22,28,sky),
    oval(30,54,14,19,pink,'none'),oval(90,54,14,19,pink,'none'),
    shape('M33 56 Q30 19 60 20 Q90 19 87 56 Q84 74 68 75 Q65 90 79 84 Q86 82 86 75 Q99 73 98 83 C93 107 51 106 52 76 Q35 75 33 56Z',sky),
    ...shine(47,52),...shine(73,52),line('M57 65 L64 65 M57 72 L62 72 M57 79 L62 79',blue,2),
    line('M45 34 Q51 28 58 28',white,4),dot(42,62,4,pink),dot(78,62,4,pink),
  ],
  fish: [
    shape('M48 41 Q63 10 84 32 L78 49 M49 76 Q64 98 81 78 L74 64',orange),
    shape('M36 57 Q12 29 12 42 Q20 58 12 75 Q13 85 36 64Z',orange),
    shape('M30 60 Q57 14 95 44 Q118 59 96 75 Q58 102 30 60Z',gold),
    shape('M64 35 Q49 60 64 84 L55 81 Q42 61 55 38Z',white),
    shape('M69 61 Q41 49 54 67 Q67 79 69 61Z',red),
    ...shine(85,52),line('M91 65 Q97 70 103 61'),dot(83,64,4,pink),
    oval(99,29,5,5,sky,blue,1.8),dot(89,20,3,sky),
  ],
  grapes: [
    ...leaf,line('M52 28 Q35 19 33 29 Q30 36 40 34',dark,2.5),
    ...[[59,82],[46,67],[72,67],[35,48],[85,48],[60,42],[59,61]].flatMap(([x,y],i)=>[
      oval(x,y,13,14,i%2?plum:lilac),dot(x-4,y-6,3,white)
    ]),
  ],
  house: [
    shape('M76 37 V20 H88 V49',red),shape('M28 48 H92 V90 H28Z',gold),
    shape('M16 50 L57 16 Q60 13 64 16 L104 50 L97 57 L60 28 L23 57Z',red),
    shape('M39 90 V66 A10 10 0 0 1 59 66 V90Z',dark),dot(53,74,2,gold),
    shape('M68 58 H84 V75 H68Z',sky),line('M76 58 V75 M68 66 H84',white,2),
    oval(60,42,5,5,sky),line('M21 91 H98',dark,4),
  ],
  insect: [
    line('M50 35 Q51 21 37 18 M70 35 Q70 21 83 18'),dot(37,18,4),dot(83,18,4),
    oval(60,40,22,17,ink),dot(52,34,3,white),dot(68,34,3,white),
    line('M27 50 L19 43 M25 64 L15 66 M35 82 L28 91 M93 50 L101 43 M95 64 L105 66 M85 82 L92 91',ink,4),
    oval(60,66,35,30,red),line('M60 37 V96'),
    ...[[45,52],[36,68],[48,81],[75,52],[84,68],[72,81]].map(([x,y])=>dot(x,y,5)),
    line('M31 59 Q32 54 36 50',cream,3),
  ],
  jellyfish: [
    ...[36,48,60,72,84].map((x,i)=>line(`M${x} 60 q-10 12 0 19 q7 7 0 ${i%2?16:11}`,i%2?plum:'#C34877',5)),
    shape('M22 56 C25 6 95 6 98 56 Q98 72 84 64 Q73 75 61 64 Q49 76 36 64 Q20 71 22 56Z',pink),
    line('M33 43 Q35 33 48 30',white,4),...smile(62,46,12),
  ],
  kite: [
    line('M63 83 Q58 105 38 93 T11 92'),shape('M26 82 L37 92 L23 98Z M47 88 L39 93 L49 100Z',sky),
    shape('M60 12 L96 39 L63 85 L25 40Z',gold),tint('M60 13 L62 40 L27 40Z M62 40 L94 40 L63 83Z',red),
    line('M60 13 L63 84 M26 40 H95'),line('M38 37 L51 27',cream,3),
  ],
  lion: [
    shape('M60 19 Q80 5 85 27 Q108 26 99 46 Q117 61 97 71 Q98 93 78 88 Q62 108 49 92 Q23 103 24 78 Q3 70 19 51 Q7 27 34 29 Q41 8 60 19Z',bark),
    oval(39,41,9,10,gold),oval(81,41,9,10,gold),oval(60,58,28,27,gold),
    ...shine(47,54),...shine(73,54),oval(60,69,15,11,cream,'none'),...snout,
    line('M49 32 L55 40 L64 32',orange,4),
  ],
  moon: [
    shape('M73 15 C18 4 5 85 59 94 Q90 98 103 67 C63 85 38 40 73 15Z',gold),
    line('M33 43 Q36 29 49 25',cream,4),line('M34 57 Q39 64 44 57 M48 70 Q53 73 56 68'),
    dot(34,68,4,pink),shape('M86 19 L90 29 L101 30 L92 38 L94 48 L85 42 L76 48 L78 37 L71 30 L82 28Z',orange),
  ],
  nest: [
    oval(60,60,43,18,bark),oval(42,47,13,19,sky),oval(78,46,13,20,cream),oval(59,53,15,22,'#88D6B6'),
    dot(38,42,2,blue),dot(45,51,3,blue),dot(56,45,2,dark),dot(63,52,2,dark),
    shape('M16 59 Q60 74 104 59 Q97 94 60 94 Q25 94 16 59Z',tan),
    line('M14 62 Q55 87 105 69 M25 77 Q60 90 91 78 M39 66 L77 87 M29 83 L82 65',bark,3.5),
    shape('M21 62 Q3 54 12 41 Q23 46 21 62Z',green),
  ],
  octopus: [
    ...['M35 58 Q13 76 11 53','M40 63 Q30 87 15 80','M47 66 Q46 91 33 92','M55 69 Q58 88 51 97',
      'M65 69 Q62 88 69 97','M73 66 Q74 91 87 92','M80 63 Q90 87 105 80','M85 58 Q107 76 109 53']
      .flatMap(d=>[line(d,ink,13),line(d,lilac,8)]),
    oval(60,45,32,30,lilac),
    tint('M31 54 Q61 69 89 54 L84 67 Q65 84 36 68Z',lilac),
    ...smile(60,49,13),line('M38 38 Q40 30 52 28',white,4),
    dot(77,33,3,plum),dot(82,40,2,plum),dot(49,72,3,plum),dot(66,77,2,plum),
  ],
  pear: [
    shape('M41 48 C44 17 77 18 80 48 C81 60 97 60 92 81 C86 104 27 104 27 74 C27 59 39 56 41 48Z','#BADA52'),
    ...leaf,line('M38 71 Q39 64 45 60',cream,5),dot(77,78,1.5,dark),dot(73,83,1.5,dark),
    dot(81,82,1.3,dark),...smile(61,65,11),
  ],
  queen: [
    oval(60,59,36,33,'#49353B'),shape('M28 96 Q30 74 60 74 Q90 74 92 96Z',plum),
    oval(60,56,25,25,'#BB7045'),shape('M34 53 Q30 24 59 25 Q88 23 87 53 Q71 45 67 38 Q58 50 34 53Z','#49353B'),
    ...smile(60,58,10),dot(35,65,4,gold),dot(85,65,4,gold),
    shape('M39 37 L31 14 L50 24 L60 9 L70 24 L89 14 L81 37Z',gold),
    shape('M60 19 L65 27 L60 33 L55 27Z',red),line('M47 81 Q60 93 73 81',cream,4),dot(60,89,4,gold),
  ],
  rabbit: [
    shape('M36 53 C4 -2 47 -12 53 43 H67 C74 -9 114 1 84 53 C104 110 16 110 36 53Z',white),
    line('M43 43 Q38 25 32 21 M77 43 Q82 25 88 21',pink,7),
    ...shine(47,59),...shine(73,59),...whiskers,shape('M55 71 H65 V80 H55Z',white),...snout,
    dot(43,74,4,pink),dot(77,74,4,pink),
  ],
  sun: [
    ...Array.from({length:12},(_,i)=>{
      const a=Math.PI*i/6,x=Math.cos(a),y=Math.sin(a);
      return line(`M${60+x*37} ${56+y*37} L${60+x*45} ${56+y*45}`,orange,5);
    }),
    oval(60,56,30,30,gold),line('M40 46 Q44 36 55 34',cream,4),
    ...smile(60,56,12),
  ],
  turtle: [
    shape('M31 64 Q20 87 38 91 Q46 94 48 67 M62 66 Q55 93 72 91 Q85 90 75 65Z',green),
    shape('M20 65 L8 60 Q9 71 24 73 M69 72 Q85 79 95 70 C120 68 115 36 95 37 Q79 37 78 56 L64 60Z',green),
    ...shine(98,50),line('M98 61 Q102 65 109 59'),dot(93,59,3,pink),
    shape('M16 68 C21 16 73 16 83 68Z',dark),
    shape('M35 43 L52 38 L64 49 L59 64 L39 64 L31 54Z','#A1CF63'),
    line('M34 43 L30 36 M64 49 L75 46 M31 54 L20 53',ink),
    shape('M16 63 H83 Q88 66 84 73 H16 Q11 69 16 63Z',gold),
  ],
  umbrella: [
    line('M60 15 V82 Q60 100 45 93 Q39 91 39 84',bark,6),
    shape('M12 57 Q20 20 60 21 Q100 21 108 57 Q92 45 80 59 Q60 46 40 59 Q28 46 12 57Z',red),
    shape('M40 59 Q41 32 60 21 Q79 32 80 59 Q60 46 40 59Z',gold),
    ...[21,78,97].map((x,i)=>tint(`M${x} ${65+(i%2)*9} q-11 15 0 15 q11 0 0 -15Z`,blue)),
    line('M28 40 L36 33',cream,3),
  ],
  violin: [
    line('M60 19 L60 41 M53 18 H67 M52 24 H68',bark,5),
    shape('M52 32 C34 22 29 49 43 52 Q49 58 36 64 C19 83 42 103 60 94 C80 103 101 82 84 64 Q72 58 77 52 C91 49 86 22 68 32Z',orange),
    shape('M56 13 H64 V61 H56Z M53 83 L60 96 L67 83Z',bark),
    line('M58 35 V84 M62 35 V84',cream,1.5),line('M49 73 Q54 72 48 66 Q44 61 50 58 M71 73 Q66 72 72 66 Q76 61 70 58 M53 71 H67',bark,3),
    line('M106 25 L93 92',bark,4),line('M103 25 L90 92',cream,1.8),
  ],
  water: [
    shape('M60 12 C49 34 27 49 27 67 A33 32 0 0 0 93 67 C93 49 71 34 60 12Z',sky),
    tint('M34 79 Q73 102 87 51 Q100 86 65 96 Q46 99 34 79Z',blue),
    ...smile(61,62,11),line('M42 51 Q47 42 52 39',white,5),dot(39,59,2.5,white),
    oval(96,32,6,6,sky,blue,2),dot(25,43,4,blue),
  ],
  xylophone: [
    line('M17 59 H103 M17 77 H103',bark,7),
    ...[red,orange,gold,green,sky,lilac].flatMap((color,i)=>{
      const x=14+16*i, y=39+i*2, h=58-i*4;
      return [shape(`M${x} ${y} h12 v${h} h-12Z`,color,ink,2),dot(x+6,59,2),dot(x+6,77,2)];
    }),
    line('M41 23 L97 36 M79 21 L23 36',bark,4),
    oval(37,21,8,8,red),oval(83,20,8,8,blue),
  ],
  yarn: [
    line('M54 86 Q89 100 99 83 T104 93',plum,5),
    line('M30 51 L16 20 M63 41 L89 14',bark,5),oval(15,19,5,5,tan),oval(90,14,5,5,tan),
    oval(54,60,35,35,lilac),
    line('M28 39 Q47 62 84 72 M23 49 Q47 76 78 84 M20 59 Q35 78 67 92 M41 48 Q55 35 77 35 M48 54 Q61 42 83 43 M57 60 Q72 49 86 51 M35 32 Q56 33 61 26 M27 37 Q41 38 43 44',plum,3.5),
    line('M39 38 Q46 48 62 52 M64 58 L80 55',white,2.5),
  ],
  zebra: [
    shape('M44 34 L45 14 L55 20 L62 9 L67 19 L76 15 L76 38Z',ink),
    shape('M36 43 C12 34 12 7 42 28 L49 34 H71 L78 28 C108 7 108 34 84 43 L80 70 Q80 95 60 96 Q40 95 40 70Z',white),
    tint('M45 34 L61 53 L73 33 L65 33 L61 40 L54 33Z M37 43 L53 49 L38 51 M83 43 L67 49 L82 52 M39 59 L56 65 L40 66 M81 59 L64 65 L80 66',ink),
    ...shine(50,55),...shine(70,55),
    line('M26 28 L35 35 M94 28 L85 35',pink,4),oval(60,81,20,15,'#7F9192'),
    dot(51,78,2.6),dot(69,78,2.6),line('M55 86 Q60 91 65 86'),
  ],
};
