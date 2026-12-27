import { HEROES, KEYS, PAD, clamp } from './catalog.ts'
import { CHAPTER_ROOMS, ROOMS, SIGNALS, TRANSIT, WORKSHOP, chapterForRoom, ids } from './world.ts'

export const SAVE_KEY='jesse.definitive.save'
export type Kit={suit:number;dye:number;outfit:number;gear:number}
export type Settings={volume:number;muted:boolean;motion:boolean;hints:boolean;assist:boolean;contrast:boolean;touch:boolean;keys:string[];pad:number[]}
export type Save={version:1;hero:number;kit:Kit[];tool:number;room:number;unlocked:number;checkpoint:number;collected:string[];coins:number;food:number[];finished:boolean;settings:Settings;updated:number}
export const defaultSettings=():Settings=>({volume:55,muted:false,motion:false,hints:true,assist:false,contrast:false,touch:false,keys:[...KEYS],pad:[...PAD]})
export const newSave=():Save=>({version:1,hero:0,kit:HEROES.map(h=>({suit:h.suit,dye:h.dye,outfit:0,gear:0})),tool:0,room:0,unlocked:0,checkpoint:235,collected:[],coins:0,food:[1,0],finished:false,settings:defaultSettings(),updated:0})
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:{}
const num=(x:unknown,a:number,b:number,d:number)=>typeof x==='number'&&Number.isFinite(x)?clamp(Math.floor(x),a,b):d
const bool=(x:unknown,d:boolean)=>typeof x==='boolean'?x:d
export function validateSave(raw:unknown):Save|null {
  const s=obj(raw), clean=newSave()
  if(s.version!==1||!Array.isArray(s.collected)||s.collected.length>512) return null
  clean.collected=[...new Set(s.collected.filter((x):x is string=>typeof x==='string'&&ids.has(x)))]
  clean.hero=num(s.hero,0,3,0)
  clean.kit=clean.kit.map((k,i)=>{
    const v=obj(Array.isArray(s.kit)?s.kit[i]:null)
    return {suit:num(v.suit,0,2,k.suit),dye:num(v.dye,0,5,k.dye),outfit:num(v.outfit,0,2,k.outfit),gear:num(v.gear,0,3,k.gear)}
  })
  clean.tool=num(s.tool,-1,3,0)
  clean.unlocked=num(s.unlocked,0,3,0)
  clean.finished=clean.collected.includes('beacon')&&clean.unlocked===3
  // Existing harbor completions unlock the extension without changing their location.
  if(clean.finished)clean.unlocked=CHAPTER_ROOMS.length-1
  if(!clean.finished||!SIGNALS.every(id=>clean.collected.includes(id))){
    clean.collected=clean.collected.filter(id=>id!=='transit-dispatch')
  }
  clean.room=num(s.room,0,TRANSIT,0)
  if(clean.room!==WORKSHOP&&chapterForRoom(clean.room)>clean.unlocked)clean.room=0
  const room=ROOMS[clean.room]
  const check=num(s.checkpoint,24,room.length-24,room.spawn[0])
  clean.checkpoint=room.spots.some(v=>v.kind==='flag'&&v.x===check&&clean.collected.includes(v.id))?check:room.spawn[0]
  clean.coins=num(s.coins,0,9999,0)
  clean.food=[0,1].map((_,i)=>num(Array.isArray(s.food)?s.food[i]:null,0,99,0))
  clean.updated=num(s.updated,0,Number.MAX_SAFE_INTEGER,0)
  const pref=obj(s.settings), defaults=clean.settings
  for (const key of ['muted','motion','hints','assist','contrast','touch'] as const) clean.settings[key]=bool(pref[key],defaults[key])
  clean.settings.volume=num(pref.volume,0,100,defaults.volume)
  clean.settings.keys=KEYS.map((k,i)=>{
    const v=Array.isArray(pref.keys)?pref.keys[i]:null
    return typeof v==='string'&&/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Escape)$/.test(v)?v:k
  })
  clean.settings.pad=PAD.map((k,i)=>num(Array.isArray(pref.pad)?pref.pad[i]:null,-1,15,k))
  return clean
}
export type Store=Pick<Storage,'getItem'|'setItem'>
export function loadSave(store:Store){
  let problem=false
  for(const key of [SAVE_KEY,`${SAVE_KEY}.previous`]){
    try{
      const value=store.getItem(key)
      if(value){const valid=validateSave(JSON.parse(value));if(valid)return {save:valid,status:problem?'Recovered previous save':'Autosave ready'};problem=true}
    }catch{problem=true}
  }
  return {save:newSave(),status:problem?'Save unavailable · original kept':'Autosave ready'}
}
export function writeSave(store:Store,save:Save,replace=false){
  try{
    const old=store.getItem(SAVE_KEY)
    if(old){
      let known:Save|null=null
      try{known=validateSave(JSON.parse(old))}catch{}
      if(!known&&!replace)return 'Unknown save kept · export this run in Settings'
      if(known)store.setItem(`${SAVE_KEY}.previous`,old)
      else store.setItem(`${SAVE_KEY}.unrecognized`,old)
    }
    store.setItem(SAVE_KEY,JSON.stringify(save))
    return 'Saved on this device'
  }catch{return 'Storage unavailable · export in Settings'}
}
