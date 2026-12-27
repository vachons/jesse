export const HEROES = [
  {id:'jesse', name:'Jesse', role:'Inventor', speed:134, jump:352, height:43, stride:5, suit:1, dye:0, food:0, trait:'A steady climber with a long reach. His inventions reveal hidden paths.'},
  {id:'nova', name:'Selam', role:'Nurturer', speed:128, jump:362, height:45, stride:6, suit:0, dye:1, food:1, trait:'Lands softly and recovers more from meals. Cats trust her.'},
  {id:'pixel', name:'Elias', role:'Technologist', speed:148, jump:369, height:39, stride:4, suit:0, dye:2, food:1, trait:'A nimble jumper with quick gadgets. Shibas follow him.'},
  {id:'shiba', name:'Woo', role:'Shiba Inu', speed:163, jump:349, height:29, stride:4, suit:0, dye:3, food:0, trait:'Low to the ground and fast on his paws. He scares away cats.'},
] as const

export const POWERS = [
  [
    {id:'paint',name:'Painter',color:'#ff677d',note:'Splash ink to weaken stone and mark nearby creatures.'},
    {id:'light',name:'Ideator',color:'#73faff',note:'Fire a flare that reveals hidden platforms and stuns foes.'},
    {id:'note',name:'Researcher',color:'#ffdf61',note:'Tag a creature to slow it and reveal hidden paths.'},
  ],
  [
    {id:'meal',name:'Chef',color:'#fc9742',note:'Lure creatures with a hot meal and recover 15 health.'},
    {id:'bounce',name:'Baker',color:'#ffe589',note:'Launch a bouncing pastry and spring into the air.'},
    {id:'seed',name:'Gardener',color:'#78f08a',note:'Grow a short-lived leafy step and entangle a foe.'},
  ],
  [
    {id:'dash',name:'Controller',color:'#62c6ff',note:'Dash through danger in a burst of energy.'},
    {id:'sound',name:'Boombox',color:'#ed80ff',note:'Pulse in all directions to push foes and ring switches.'},
    {id:'spark',name:'Technician',color:'#fcf244',note:'Send a seeking drone to charge switches or stun a foe.'},
  ],
  [
    {id:'bark',name:'Bark',color:'#ffb13e',note:'Knock foes away with a powerful shockwave.'},
    {id:'charm',name:'Cute',color:'#ff91cc',note:'Calm nearby creatures and heal 12 health.'},
    {id:'sniff',name:'Tracker',color:'#89f7ba',note:'Reveal hidden platforms and follow a trail to treasure.'},
  ],
] as const

export type Power = (typeof POWERS)[number][number]['id']
export const TOOLS = [
  {name:'Sword', icon:'sword', info:'A sweeping arc. Deals two damage up close.'},
  {name:'Pickaxe', icon:'pick', info:'Shatter cracked boulders with one hit.'},
  {name:'Shovel', icon:'shovel', info:'Dig up promising patches of earth.'},
  {name:'Flashlight', icon:'torch', info:'Toggle the beam with Strike. Aim with the pointer or movement.'},
] as const
export const FOODS = [
  {name:'Orchard apple', icon:'apple', heal:12, fill:26},
  {name:'Hearth bread', icon:'bread', heal:25, fill:44},
] as const
export const DYES = [
  {name:'Lagoon', coat:'#1484ac', scarf:'#ff4923'},
  {name:'Marigold', coat:'#f1a526', scarf:'#09c9ba'},
  {name:'Cobalt', coat:'#1778da', scarf:'#ffbc19'},
  {name:'Ember', coat:'#bb3844', scarf:'#fd4332'},
  {name:'Wildflower', coat:'#9542cb', scarf:'#ff78b7'},
  {name:'Moss', coat:'#51935b', scarf:'#ffc452'},
] as const
export const OUTFITS = ['Explorer', 'Field', 'Stealth']
export const GEAR = ['None','Goggles','Cap','Headlamp']
export const CHAPTERS = [
  {id:'pass',label:'Prologue',title:'Verdant Pass',objective:'Reach the Citadel',lore:'The beacon above the falls has gone dark. An old trail winds east to the gates.',tip:'Follow the flags. Place the crate on the brass plate to lift the gate, or power the switch.'},
  {id:'citadel',label:'Chapter 1',title:'Citadel Arrival',objective:'Ring the sky bells',lore:'Two bells carry the news across the valley. The upper bell has been silent for years.',tip:'Climb the tower and cross the high walk. Ring both bells, then enter the east arch.'},
  {id:'prism',label:'Chapter 2',title:'Prism Workshop District',objective:'Align the prism relays',lore:'The keeper marked each relay with a number. The workshop comes to life when they sing in order.',tip:'Activate I, II and III in order. Watch the sentry’s eye: strike after it fires.'},
  {id:'harbor',label:'Chapter 3',title:'Research Harbor',objective:'Relight the beacon',lore:'Across the water, one last lens waits for a spark. The cable ferry still runs between the docks.',tip:'Ride the ferry, scale the last cliff and light the beacon at the end of the pier.'},
  {id:'transit',label:'Chapter 4',title:'Prototype Transit Loop',objective:'Reopen the transit line',lore:'The harbor light wakes a forgotten rail station. Its yard, bridge and spire signals are still out of alignment.',tip:'Align all three signals in any order, then use the dispatch console. Call the lift from a landing; aboard it, interact to go up, or hold Down and interact to descend.'},
] as const
export const ACTIONS = ['left','right','up','down','jump','sprint','strike','interact','fire','power','heroes','pack','map','journal','wardrobe','tools','stow','pause'] as const
export type Action = typeof ACTIONS[number]
export const LABELS = ['Left','Right','Climb up','Crouch / down','Jump','Sprint','Strike','Interact','Fire','Power','Crew','Backpack','Map','Journal','Wardrobe','Tools','Stow','Pause']
export const KEYS = ['KeyA','KeyD','KeyW','KeyS','Space','ShiftLeft','KeyX','KeyE','KeyP','KeyQ','KeyC','KeyB','KeyM','KeyJ','KeyV','KeyT','KeyR','Escape']
export const PAD = [14,15,12,13,0,7,2,3,5,1,4,6,8,10,-1,-1,11,9]
export const PAD_NAMES = ['A','B','X','Y','LB','RB','LT','RT','View','Start','LS','RS','Up','Down','Left','Right']
export const KEY_NAMES:Record<string,string> = {ShiftLeft:'Shift',ShiftRight:'Shift',Space:'Space',Escape:'Esc',ControlLeft:'Ctrl',AltLeft:'Alt'}
export const readableKey=(code:string)=>KEY_NAMES[code]||code.replace(/^(Key|Digit|Arrow)/,'')
export const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
export const approach=(x:number,target:number,step:number)=>x+clamp(target-x,-step,step)
