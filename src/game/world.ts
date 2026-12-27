export type Tile = {x:number;y:number;w:number;h:number;kind:'earth'|'deck'|'stone'|'secret'; dx?:number;dy?:number}
export type Prop = {x:number;y:number;kind:'oak'|'sign'|'lamp'|'bush'|'pine'|'fungus'|'flag'|'house'|'arch'|'tower'; w:number}
export type Spot = {id:string;x:number;y:number;kind:'coin'|'gem'|'chest'|'apple'|'bread'|'flag'|'door'|'switch'|'bell'|'relays'|'beacon'|'soil'|'rock'|'exit'|'lift-call'|'signal'|'dispatch'; label?:string; target?:number; order?:number}
export type LiftPlan={x:number;width:number;floors:readonly number[];speed:number}
export type Room={name:string;length:number;spawn:[number,number]; tiles:Tile[];ladder:[number,number,number][];props:Prop[];spots:Spot[];foes:[number,number,number,'spider'|'wolf'|'sentry'][];crate?:number;plate?:number;gate?:number; interior?:boolean;lift?:LiftPlan}
// Saved room indices are stable. The workshop is not a campaign chapter.
export const WORKSHOP=4, TRANSIT=5
export const CHAPTER_ROOMS=[0,1,2,3,TRANSIT] as const
export const chapterForRoom=(room:number)=>Math.max(0,CHAPTER_ROOMS.findIndex(id=>id===room))
export const SIGNALS=['transit-yard','transit-bridge','transit-spire'] as const
const floor=(x:number,y:number,w:number,h=155,kind:Tile['kind']='earth'):Tile=>({x,y,w,h,kind})
const deck=(x:number,y:number,w:number,dx=0,dy=0):Tile=>({x,y,w,h:12,kind:'deck',dx,dy})
const p=(kind:Prop['kind'],x:number,y:number,w:number):Prop=>({kind,x,y,w})
const item=(id:string,kind:Spot['kind'],x:number,y:number,label?:string,target?:number,order?:number):Spot=>({id,kind,x,y,label,target,order})
const trail=(id:string,x:number,y:number,n:number,spacing=32)=>Array.from({length:n},(_,i)=>item(`${id}${i}`,'coin',x+i*spacing,y))
export const ROOMS: Room[]=[
  {name:'Verdant Pass',length:1792,spawn:[235,329],tiles:[
    floor(0,329,442),deck(478,298,94),floor(615,321,261),deck(729,253,127),floor(945,336,342),
    deck(1305,309,76,20,13),floor(1401,313,391),floor(1111,253,95,14,'secret'),floor(1196,195,80,14,'secret'),deck(1429,244,116),
  ], ladder:[[800,253,321],[1464,244,313]],props:[
    p('oak',-45,329,288),p('pine',118,331,169),p('bush',24,331,94),p('bush',151,331,53),p('fungus',137,329,37),
    p('sign',314,330,43),p('lamp',390,332,30),p('bush',398,329,55),p('pine',633,321,136),p('flag',671,321,58),
    p('bush',801,321,57),p('lamp',943,336,38),p('house',976,336,125),p('bush',1209,336,76),p('pine',1435,313,142),
    p('arch',1639,313,110),p('lamp',1581,313,37),
  ],spots:[
    ...trail('v',329,304,3,32),...trail('b',486,274,3),...trail('r',770,230,3),
    item('pass-flag','flag',670,321,'Save at trail marker'),item('pass-chest','chest',712,321,'Open trail chest'),
    item('camp-apple','apple',846,305,'Gather orchard apple'),item('pass-mem','gem',1237,173),
    item('workshop','door',1038,336,'Enter keeper’s workshop',4),item('pass-switch','switch',1136,336,'Raise the trail gate'),
    item('pass-exit','exit',1694,313,'Enter the Citadel',1),item('loam','soil',1516,313,'Dig the soft soil'),
  ],foes:[[836,321,32,'spider'],[1525,313,85,'wolf']],crate:1086,plate:1192,gate:1254},
  {name:'Citadel Arrival',length:1710,spawn:[115,345],tiles:[
    floor(0,345,385,150,'stone'),deck(420,315,128,29,12),floor(610,335,360,150,'stone'),floor(687,244,150,25,'stone'),
    floor(855,199,180,20,'stone'),deck(1054,218,125,25,10),floor(1228,300,482,180,'stone'),floor(1308,229,170,20,'stone'),
  ],ladder:[[735,244,335],[895,199,335],[1392,229,300]],props:[
    p('arch',33,345,111),p('lamp',290,345,39),p('tower',709,335,198),p('flag',805,244,51),p('tower',1270,300,195),
    p('lamp',1504,300,43),p('arch',1545,300,124),
  ],spots:[...trail('c',217,318,4,29),...trail('ct',728,220,3),item('cit-flag','flag',635,335,'Save at trail marker'),
    item('bell-i','bell',775,244,'Ring the first sky bell'),item('bell-ii','bell',1357,229,'Ring the high sky bell'),
    item('cit-mem','gem',1003,172),item('cit-chest','chest',1454,229,'Open tower trunk'),item('cit-exit','exit',1606,300,'Enter Prism Workshop',2),
  ],foes:[[321,345,40,'spider'],[796,335,69,'spider'],[1510,300,55,'wolf']]},
  {name:'Prism Workshop District',length:1500,spawn:[120,343],tiles:[
    floor(0,343,535,152,'stone'),floor(294,269,136,20,'stone'),deck(559,319,95,37,29),floor(715,343,785,156,'stone'),
    floor(785,260,169,20,'stone'),deck(990,226,105,55,0),floor(1150,271,213,20,'stone'),floor(1209,182,90,14,'secret'),
  ],ladder:[[350,269,343],[854,260,343],[1241,271,343]],props:[
    p('house',-30,343,218),p('lamp',214,343,40),p('tower',285,343,173),p('house',728,343,230),
    p('flag',1107,343,54),p('arch',1335,343,119),
  ],spots:[...trail('p',240,321,3),item('relay-i','relays',380,269,'Tune relay I',undefined,0),
    item('relay-ii','relays',909,260,'Tune relay II',undefined,1),item('relay-iii','relays',1297,271,'Tune relay III',undefined,2),
    item('prism-flag','flag',764,343,'Save at trail marker'),item('prism-mem','gem',1246,158),
    item('sentinel-rock','rock',1304,343,'Break the cracked rock'),item('prism-exit','exit',1397,343,'Take the harbor road',3),
  ],foes:[[398,343,48,'sentry'],[1024,343,79,'sentry'],[1280,271,37,'spider']]},
  {name:'Research Harbor',length:1740,spawn:[104,333],tiles:[
    floor(0,333,369,147,'stone'),deck(379,341,173,201,6),floor(750,331,270,150,'stone'),deck(1042,302,112),
    floor(1203,312,537,150,'stone'),floor(1398,221,210,25,'stone'),floor(1504,155,159,25,'stone'),
  ],ladder:[[1440,221,312],[1543,155,221]],props:[
    p('house',14,333,208),p('lamp',304,333,41),p('lamp',805,331,36),p('flag',841,331,47),p('tower',1383,312,241),
    p('arch',1564,312,120),
  ],spots:[...trail('h',247,307,3),...trail('ha',903,305,3),item('harbor-flag','flag',835,331,'Save at dock marker'),
    item('harbor-chest','chest',950,331,'Open the dock trunk'),item('harbor-mem','gem',1486,197),
    item('beacon','beacon',1594,155,'Light the beacon'),item('harbor-transit','exit',1642,155,'Enter Prototype Transit Loop',TRANSIT),
  ],foes:[[972,331,35,'wolf'],[1330,312,84,'sentry']]},
  {name:'Keeper’s Workshop',length:820,spawn:[151,337],interior:true,tiles:[floor(0,337,820,180,'stone'),deck(372,258,200)],
    ladder:[[435,258,337]],props:[p('lamp',348,337,55),p('lamp',710,337,39)],
    spots:[item('out','door',108,337,'Return to Verdant Pass',0),item('keeper-chest','chest',528,258,'Open the keeper’s trunk'),
      item('keeper-mem','gem',664,308), item('keeper-bread','bread',452,235,'Pack hearth bread')],foes:[]},
  {name:'Prototype Transit Loop',length:1650,spawn:[115,355],lift:{x:520,width:105,floors:[355,250,145],speed:105},tiles:[
    floor(0,355,520,170,'stone'),floor(625,355,475,170,'stone'),
    floor(627,250,262,25,'stone'),deck(908,277,98),floor(1032,240,250,25,'stone'),
    floor(342,145,178,22,'stone'),floor(627,145,221,22,'stone'),
    deck(867,169,99,20,8),floor(996,145,249,22,'stone'),deck(1265,175,104,0,14),floor(1390,145,260,25,'stone'),
    floor(1080,303,107,14,'secret'),floor(1195,278,85,14,'secret'),
  ],ladder:[[700,250,355]],props:[
    p('arch',12,355,116),p('lamp',186,355,34),p('lamp',464,355,41),p('tower',630,355,203),
    p('flag',732,250,47),p('lamp',1070,240,32),p('lamp',741,145,40),p('tower',1399,145,224),
  ],spots:[
    ...trail('transit-coin-yard',177,332,3),...trail('transit-coin-high',880,143,3),
    item(SIGNALS[0],'signal',313,355,'Align the yard signal',undefined,0),
    item('transit-call-yard','lift-call',494,355,'Call lift to Yard',undefined,0),
    item('transit-call-bridge','lift-call',649,250,'Call lift to Bridge',undefined,1),
    item('transit-call-spire','lift-call',649,145,'Call lift to Spire',undefined,2),
    item('transit-flag','flag',754,250,'Save at bridge station'),
    item(SIGNALS[1],'signal',1116,240,'Align the bridge signal',undefined,1),
    item('transit-cache','chest',399,145,'Open the maintenance trunk'),
    item('transit-memory','gem',1206,254),
    item(SIGNALS[2],'signal',1460,145,'Align the spire signal',undefined,2),
    item('transit-dispatch','dispatch',1578,145,'Reopen the transit line'),
  ],foes:[[375,355,52,'spider'],[1164,240,48,'sentry'],[1173,145,44,'sentry']]},
]
export const GEMS=ROOMS.flatMap(r=>r.spots.filter(s=>s.kind==='gem').map(s=>s.id))
export const ids = new Set(ROOMS.flatMap((r,room)=>[
  ...r.spots.filter(s=>s.kind!=='door'&&s.kind!=='exit'&&s.kind!=='lift-call').map(s=>s.id),
  ...r.foes.map((_,i)=>`foe-${room}-${i}`),
]))
export const platforms=(tile:Tile,t:number)=>({x:tile.x+(tile.dx||0)*(1-Math.cos(t*0.95))/2,y:tile.y+(tile.dy||0)*Math.sin(t*1.3)})
export const STEP=1/60
