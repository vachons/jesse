'use client'

import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent as ReactKey } from 'react'
import { ACTIONS, CHAPTERS, DYES, FOODS, GEAR, HEROES, KEYS, LABELS, OUTFITS, PAD_NAMES, POWERS, TOOLS, readableKey, type Action } from '@/game/catalog'
import { AudioBus, Devices, defaultPad } from '@/game/device'
import { drawActor, drawWorld, HEIGHT, ICONS, loadArt, type IconName } from '@/game/render'
import { Game } from '@/game/sim'
import { defaultSettings, loadSave, newSave, validateSave, writeSave, type Save, type Settings } from '@/game/save'
import { CHAPTER_ROOMS, GEMS, ROOMS, STEP, WORKSHOP, chapterForRoom } from '@/game/world'
import { createBackup, retrieveBackup } from './expedition-backup'

type Panel='crew'|'pack'|'tools'|'map'|'journal'|'wardrobe'|'suits'|'settings'|'controls'|'studio'
const metal='border border-[#454955] bg-[#22252d] shadow-[inset_0_1px_0_#ffffff16,0_2px_0_#0c0d12]'
const box='border border-[#65626a] bg-[#171a22f0] shadow-[0_3px_0_#121421aa,inset_0_1px_0_#ffffff20,0_8px_24px_#14243e50]'
const btn=`flex min-h-11 items-center justify-center gap-2 rounded-[4px] px-3 py-2 text-sm font-semibold text-[#f6edd9] transition-colors hover:border-[#d8b86e] hover:bg-[#343039] disabled:opacity-55 ${metal}`
const gold='text-[#ffdb87]'
const h2='font-pixel text-[clamp(28px,4vw,46px)] leading-none text-[#ffe2a5]'
const detail='text-[14px] leading-relaxed text-[#c2c5d3]'
const iconLookup={
  sound:<><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></>,
  mute:<><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 10 5 5m0-5-5 5"/></>,
  gear:<><path d="M10 3h4l.7 2.6 2.2 1.3 2.6-.7 2 3.5-1.9 1.9v1l1.9 1.9-2 3.5-2.6-.7-2.2 1.3L14 21h-4l-.7-2.4-2.2-1.3-2.6.7-2-3.5 1.9-1.9v-1L2.5 9.7l2-3.5 2.6.7 2.2-1.3z"/><circle cx="12" cy="12" r="3"/></>,
  fullscreen:<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>,
  sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/></>,
  x:<path d="m6 6 12 12M18 6 6 18"/>,
  arrow:<path d="M5 12h13m-5-5 5 5-5 5"/>,
  help:<><circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.6 2.6 0 1 1 4.1 2.1c-1 .8-1.5 1.1-1.5 2.9m0 2.4v.2"/></>,
  flag:<path d="M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>,
  lock:<><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></>,
  shield:<path d="M12 2 4 6v7c0 4 4 7 8 9 4-2 8-5 8-9V6zM8 12l3 3 5-6"/>,
  chevron:<path d="m6 9 6 6 6-6"/>,
  keyboard:<><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h1m4 0h1m4 0h1m-11 6h12"/></>,
}
function LineIcon({name,size=20}:{name:keyof typeof iconLookup;size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{iconLookup[name]}</svg>
}
function PixelIcon({name,size=24}:{name:IconName;size?:number}){
  const i=ICONS.indexOf(name)
  return <span aria-hidden="true" className="inline-block shrink-0 bg-[url('/game/icons.png')] bg-no-repeat [image-rendering:pixelated]" style={{width:size,height:size,backgroundSize:`${size*4}px`,backgroundPosition:`-${i%4*size}px -${Math.floor(i/4)*size}px`}}/>
}
function Portrait({hero,size=66}:{hero:number;size?:number}){
  return <span aria-hidden="true" className="inline-block shrink-0 bg-[url('/game/avatar.png')] bg-no-repeat [image-rendering:pixelated]" style={{width:size,height:size,backgroundSize:`${size*2}px`,backgroundPosition:`-${hero%2*size}px -${Math.floor(hero/2)*size}px`}}/>
}
function Keycap({children}:{children:ReactNode}){
  return <kbd className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-[3px] border border-[#5d606c] border-b-2 bg-[#292c36] px-1.5 font-mono text-xs leading-none text-[#fff2d6]">{children}</kbd>
}
function Meter({name,icon,value,color}:{name:string;icon:IconName;value:number;color:string}){
  return <div className="grid grid-cols-[16px_1fr_28px] items-center gap-1.5" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
    <PixelIcon name={icon} size={15}/><span className="block h-[7px] overflow-hidden border border-black/50 bg-[#0b0e15]">
      <span className={`block h-full border-t border-white/25 ${color}`} style={{width:`${value}%`}}/>
    </span><span className="text-right font-mono text-xs leading-none tabular-nums text-[#fcf0d6]">{value}</span>
  </div>
}
const panelNames:Record<Panel,string>={crew:'Choose your hero',pack:'Backpack',tools:'Tools & equipment',map:'World map',journal:'Expedition journal',wardrobe:'Wardrobe',suits:'Power suits',settings:'Settings',controls:'Field controls',studio:'Animation studio'}
const bindings:Partial<Record<Action,Panel>>={heroes:'crew',pack:'pack',map:'map',journal:'journal',wardrobe:'wardrobe',tools:'tools',pause:'settings'}
type View={hero:number;room:number;unlocked:number;coins:number;hp:number;energy:number;hunger:number;task:number;finished:boolean;dispatched:boolean;message:string;prompt:string;gems:number;tool:number}
function view(g:Game):View{
  return {hero:g.save.hero,room:g.save.room,unlocked:g.save.unlocked,coins:g.save.coins,hp:Math.ceil(g.hp),energy:Math.ceil(g.energy),hunger:Math.ceil(g.hunger),task:g.progress,finished:g.save.finished,dispatched:g.have.has('transit-dispatch'),message:g.msgTimer>0?g.message:'',prompt:g.liftPrompt||g.nearby?.label||'',gems:GEMS.filter(s=>g.have.has(s)).length,tool:g.save.tool}
}
const equal=(a:View,b:View)=>Object.keys(a).every(k=>a[k as keyof View]===b[k as keyof View])
const chapters=CHAPTERS.map((c,i)=>({...c,index:i,room:CHAPTER_ROOMS[i],seal:['◆','♜','✶','⚑','↟'][i]}))
const targets=[1,2,3,1,4]

export default function Expedition(){
  const gameRef=useRef<Game|null>(null);if(!gameRef.current)gameRef.current=new Game()
  const g=gameRef.current
  const [hud,setHud]=useState(()=>view(g))
  const [settings,setSettings]=useState<Settings>(()=>defaultSettings())
  const [status,setStatus]=useState('Autosave ready')
  const [panel,setPanel]=useState<Panel|null>(null),openRef=useRef<Panel|null>(null)
  const [art,setArt]=useState<Awaited<ReturnType<typeof loadArt>>>()
  const [artError,setArtError]=useState(false),[expanded,setExpanded]=useState(true)
  const [mapSelection,setMapSelection]=useState(0)
  const [revision,setRevision]=useState(0)
  const [remap,setRemap]=useState<number|null>(null), remapRef=useRef<number|null>(null)
  const [syncText,setSyncText]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false)
  const [restore,setRestore]=useState<Save|null>(null), [reset,setReset]=useState(false)
  const [inspect,setInspect]=useState({hero:0,frame:0,direction:1,rate:0,anchors:true})
  const [diagnostic,setDiagnostic]=useState({fps:0,render:0,update:0,entities:0})
  const [studio,setStudio]=useState(false)
  const inputRef=useRef(new Devices()),audioRef=useRef(new AudioBus())
  const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<HTMLDivElement>(null),shell=useRef<HTMLElement>(null),dialog=useRef<HTMLDialogElement>(null)
  const lastFocus=useRef<HTMLElement|null>(null), width=useRef(768)
  const flush=()=>{setHud(view(g));setRevision(r=>r+1)}
  const save=()=>{
    if(!g.dirty)return
    g.dirty=false;g.save.updated=Date.now()
    setStatus(writeSave(window.localStorage,g.save))
  }
  const show=(p:Panel|null)=>{
    if(p&&openRef.current===null)lastFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null
    if(p==='map')setMapSelection(chapterForRoom(g.save.room))
    remapRef.current=null;setRemap(null);setReset(false);setRestore(null)
    openRef.current=p;inputRef.current.pause();setPanel(p);flush()
  }
  const applySettings=(partial:Partial<Settings>)=>{
    g.save.settings={...g.save.settings,...partial}
    setSettings(g.save.settings);g.dirty=true;save()
  }
  useEffect(()=>{
    const loaded=loadSave(window.localStorage)
    g.replace(loaded.save);g.dirty=false
    if(!loaded.save.updated&&matchMedia('(prefers-reduced-motion: reduce)').matches)g.save.settings.motion=true
    setSettings(g.save.settings);setStatus(loaded.status);setHud(view(g))
    setStudio(process.env.NODE_ENV==='development'&&new URLSearchParams(location.search).has('studio'))
    let active=true
    loadArt().then(a=>{if(active)setArt(a)}).catch(()=>{if(active)setArtError(true)})
    return ()=>{active=false}
  },[g])
  useEffect(()=>{
    audioRef.current.volume=settings.volume/100
    audioRef.current.muted=settings.muted
  },[settings.volume,settings.muted])
  useEffect(()=>{
    const c=canvas.current,host=stage.current
    if(!c||!host)return
    const ctx=c.getContext('2d',{alpha:false})
    if(!ctx){setArtError(true);return}
    const input=inputRef.current,audio=audioRef.current
    const resize=()=>{
      const {width:w,height:h}=host.getBoundingClientRect()
      const logical=Math.max(1,Math.round(w/Math.max(h,1)*HEIGHT))
      const nextW=Math.max(310,logical)
      if(c.width!==nextW)c.width=nextW
      if(c.height!==HEIGHT)c.height=HEIGHT
      width.current=nextW;g.width=nextW
      if(g.tick<3)g.camera=Math.max(0,g.x-nextW*.39)
    }
    const observer=new ResizeObserver(resize);observer.observe(host);resize()
    let animation=0,last=0,acc=0,nextUI=0,nextSave=0,sampleStart=0,frames=0,render=0,update=0
    g.event=s=>audio.play(s,g.save.hero)
    function loop(now:number){
      if(!ctx)return
      const elapsed=last?Math.min(.09,(now-last)/1000):STEP
      last=now
      const before=performance.now()
      if(openRef.current){
        acc=0;input.menu(g.save.settings)
      }else{
        acc+=elapsed
        while(acc>=STEP){
          const data=input.sample(g.save.settings)
          for(const a of data.pressed){const p=bindings[a];if(p){show(p);break}}
          if(data.pressed.has('stow')){g.save.tool=-1;g.torch=false;g.dirty=true;g.msg('Tool stowed')}
          if(!openRef.current)g.step(data)
          acc-=STEP
        }
      }
      const end=performance.now();update+=end-before
      drawWorld(ctx,art,g,width.current,openRef.current?1:acc/STEP)
      render+=performance.now()-end;frames++
      if(now>=nextUI){
        const next=view(g)
        setHud(prev=>equal(prev,next)?prev:next)
        nextUI=now+110
      }
      if(now>=nextSave){save();nextSave=now+325}
      if(now-sampleStart>=1500){
        if(sampleStart&&openRef.current==='studio')setDiagnostic({fps:Math.round(frames*1000/(now-sampleStart)),render:render/frames,update:update/frames,entities:g.foes.filter(f=>f.hp>0).length+g.shots.length+g.effects.length+1})
        sampleStart=now;frames=0;render=0;update=0
      }
      animation=requestAnimationFrame(loop)
    }
    animation=requestAnimationFrame(loop)
    const keyboard=(e:KeyboardEvent)=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      if(openRef.current&&remapRef.current!==null){
        e.preventDefault()
        if(e.code!=='Escape'&&/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/.test(e.code)){
          const keys=[...g.save.settings.keys], i=remapRef.current,j=keys.indexOf(e.code)
          if(j>=0)keys[j]=keys[i]
          keys[i]=e.code
          applySettings({keys})
        }
        remapRef.current=null;setRemap(null);return
      }
      if(openRef.current)return
      if(e.target instanceof HTMLElement&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return
      if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return
      const a=input.key(e.code,g.save.settings)
      if(!a)return
      e.preventDefault()
      if(e.repeat)return
      audio.unlock()
      if(bindings[a]){show(bindings[a]!);return}
      if(!input.keys.has(e.code))input.keys.add(e.code)
      // A brief key tap survives even when press and release fall between frames.
      input.queued.add(a)
    }
    const up=(e:KeyboardEvent)=>{input.keys.delete(e.code)}
    const clear=()=>input.clear()
    const visibility=()=>{if(document.hidden){clear();save();last=0;acc=0}}
    window.addEventListener('keydown',keyboard);window.addEventListener('keyup',up)
    window.addEventListener('blur',clear);window.addEventListener('gamepaddisconnected',clear)
    window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',visibility)
    return ()=>{
      observer.disconnect();cancelAnimationFrame(animation);g.event=undefined
      window.removeEventListener('keydown',keyboard);window.removeEventListener('keyup',up)
      window.removeEventListener('blur',clear);window.removeEventListener('gamepaddisconnected',clear)
      window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',visibility)
    }
  // The simulation owns live state; restart the renderer only when its sheets arrive.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[art,g])
  useEffect(()=>{
    const el=dialog.current
    if(!el)return
    if(panel){
      if(!el.open)el.showModal()
      if(!el.contains(document.activeElement))el.querySelector<HTMLElement>('[aria-label="Close menu"]')?.focus({preventScroll:true})
    }else if(el.open){
      el.close()
      lastFocus.current?.focus({preventScroll:true})
      lastFocus.current=null
    }
  },[panel])
  const chooseHero=(id:number)=>{g.save.hero=id;g.dirty=true;g.msg(`${g.hero.name} joined the trail`);save();flush()}
  const tuneKit=(k:Partial<Save['kit'][number]>)=>{
    Object.assign(g.kit,k);g.dirty=true;save();flush()
  }
  const download=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(g.save,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download='jesse-expedition.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const restoreSave=(data:Save)=>{
    g.replace(data);setSettings(g.save.settings);g.dirty=false;g.save.updated=Date.now()
    setStatus(writeSave(window.localStorage,g.save,true));flush();setRestore(null);setReset(false);setSyncText('Save restored on this device.')
  }
  const full=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.current?.requestFullscreen()}
    catch{g.msg('Fullscreen is unavailable in this preview');flush()}
  }
  const act=(a:Action)=>{
    const i=inputRef.current
    audioRef.current.unlock();i.queued.add(a)
  }
  const touch=(a:Action,label:string,content:ReactNode)=>(
    <button key={a} aria-label={label} className={`${btn} h-11 min-w-11 touch-none px-2.5`}
      onPointerDown={e=>{e.preventDefault();audioRef.current.unlock();e.currentTarget.setPointerCapture(e.pointerId);inputRef.current.touch.set(e.pointerId,a);if(a==='jump'||a==='interact'||a==='strike'||a==='power')act(a)}}
      onLostPointerCapture={e=>inputRef.current.touch.delete(e.pointerId)} onPointerUp={e=>inputRef.current.touch.delete(e.pointerId)}
      onPointerCancel={e=>inputRef.current.touch.delete(e.pointerId)} onClick={e=>{if(e.detail===0&&!inputRef.current.touch.size)act(a)}}>
      {content}
    </button>
  )
  const chapter=chapterForRoom(hud.room), mission=CHAPTERS[chapter], hero=HEROES[hud.hero], kit=g.save.kit[hud.hero]
  const missionTitle=chapter===3&&hud.finished?'Beacon restored':chapter===4&&hud.dispatched?'Transit line open':mission.objective
  const missionHint=chapter===3&&hud.finished?'The beacon has reopened the route. Enter the east arch or travel from the map.':chapter===4&&hud.dispatched?'The line is running again. Revisit the maintenance decks to look for hidden caches and memories.':mission.tip
  const key=(a:Action)=>readableKey(settings.keys[ACTIONS.indexOf(a)])
  const jump=()=>stage.current?.focus({preventScroll:true})
  const onDialogKey=(e:ReactKey<HTMLDialogElement>)=>{
    if(e.key==='Escape'){e.preventDefault();show(null);return}
    if(e.key==='Enter'&&!e.nativeEvent.isTrusted&&e.target instanceof HTMLButtonElement){e.preventDefault();e.target.click();return}
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
    if(panel==='map'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setMapSelection(Math.max(0,Math.min(chapters.length-1,mapSelection+(e.key==='ArrowRight'?1:-1))));return}
    if(e.key.startsWith('Arrow')){
      const list=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select'))
      const i=list.indexOf(document.activeElement as HTMLElement)
      e.preventDefault();list[(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)+list.length)%list.length]?.focus()
    }
  }
  const toolButton=(id:number)=>{g.save.tool=id;g.torch=false;g.dirty=true;save();flush()}
  const tile=(active:boolean)=>`${btn} min-h-14 justify-start text-left ${active?'!border-[#e0b86b] !bg-[#41372c]':''}`
  const go=(id:number)=>{if(g.travel(id)){save();show(null);lastFocus.current=stage.current}}
  return <main ref={shell} className="flex min-h-svh flex-col bg-[#101217] text-[#f3eee4] selection:bg-[#e0b86b] selection:text-[#181822] md:h-svh md:min-h-[650px]">
    <header className="relative z-10 flex min-h-[76px] flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#60616a] bg-[#1b1e25] px-4 py-2 shadow-[0_4px_0_#161b28cc] sm:px-6">
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="grid size-10 place-items-center rounded-[5px] border border-[#9c7442] bg-[#2b292b] text-[#ffd07c] shadow-[inset_0_0_0_2px_#171a20]"><svg viewBox="0 0 32 32" fill="none" className="size-7"><path d="m16 3 10 7v11l-10 8-10-8V10z" stroke="currentColor" strokeWidth="1.5"/><path d="M16 7v9l-6 4 6 5 6-5-6-4" fill="#efad54"/><path d="m16 7 6 6-6 3-6-3z" fill="#fff1b3"/><path d="M12 20h8" stroke="#492d2b" strokeWidth="2"/></svg></div>
        <div>
          <h1 className="font-pixel text-[36px] leading-[.82] tracking-[.025em] text-[#fff0cc]">JESSE<span className="text-[#ffca66]">.EXE</span></h1>
          <p className="mt-1.5 font-mono text-[12px] font-semibold leading-none tracking-[.16em] text-[#bdc1cf]">DEFINITIVE EDITION</p>
        </div>
      </div>
      <div className="hidden items-center gap-2.5 rounded-[3px] border border-[#3d414a] bg-[#14171e] px-3 py-2 font-mono text-xs font-semibold tracking-[.14em] text-[#d9dfdc] lg:flex">
        <span className="size-1.5 bg-[#98dba2] shadow-[0_0_8px_#96e8a6]"/> EXPEDITION MODE
      </div>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button type="button" className={btn} aria-label={settings.muted?'Unmute audio':'Mute audio'} aria-pressed={settings.muted} title="Audio" onClick={()=>{audioRef.current.unlock();applySettings({muted:!settings.muted})}}><LineIcon name={settings.muted?'mute':'sound'}/></button>
        <button type="button" className={`${btn} hidden sm:flex`} aria-label="Fullscreen" title="Fullscreen" onClick={()=>void full()}><LineIcon name="fullscreen"/></button>
        <button type="button" className={btn} aria-label="Settings" title="Settings" onClick={()=>show('settings')}><LineIcon name="gear"/></button>
      </div>
    </header>

    <section aria-label="Playable expedition" ref={stage} tabIndex={0} className="relative isolate min-h-[520px] flex-1 overflow-hidden bg-[#5eacd0] outline-offset-[-3px] md:min-h-0"
      onPointerDown={e=>{if(e.target===canvas.current){stage.current?.focus({preventScroll:true});audioRef.current.unlock()}}}>
      <canvas ref={canvas} width={768} height={HEIGHT} className="absolute inset-0 size-full [image-rendering:pixelated]" aria-label={`${ROOMS[hud.room].name} game view`} onPointerMove={e=>{
        const bounds=e.currentTarget.getBoundingClientRect()
        inputRef.current.aim=[(e.clientX-bounds.left)/bounds.width*width.current+g.camera,(e.clientY-bounds.top)/bounds.height*HEIGHT]
      }} onPointerLeave={()=>{inputRef.current.aim=undefined}}/>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-linear-to-b from-[#10243f80] to-transparent"/>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-linear-to-t from-[#10121ed9] to-transparent"/>

      <div className={`${box} pointer-events-auto absolute top-4 left-4 flex w-[216px] gap-2 rounded-[5px] p-2 sm:top-5 sm:left-6 sm:w-[250px] sm:gap-3 sm:p-2.5`}>
        <button type="button" aria-label="Change character" onClick={()=>show('crew')} className="grid size-[65px] shrink-0 place-items-end overflow-hidden rounded-[3px] border border-[#a48455] bg-[radial-gradient(ellipse_at_bottom,#627775,#24344e)] shadow-[inset_0_0_0_2px_#171e2b] sm:size-[76px]">
          <Portrait hero={hud.hero} size={68}/>
        </button>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-1.5"><span className="font-pixel text-[25px] leading-none text-[#fff0ce]">{hero.name}</span><span className="rounded-[2px] border border-[#66543a] bg-[#413626] px-1.5 py-0.5 font-mono text-xs font-bold leading-none text-[#ffe2a0]">LV {1+Math.floor((hud.coins*10+hud.gems*40)/260)}</span></div>
          <div className="grid gap-1.5">
            <Meter name="Health" icon="heart" value={hud.hp} color="bg-[#e85e55]"/>
            <Meter name="Energy" icon="bolt" value={hud.energy} color="bg-[#55bfed]"/>
            <Meter name="Hunger" icon="meal" value={hud.hunger} color="bg-[#efa43f]"/>
          </div>
        </div>
      </div>

      <div className={`pointer-events-none absolute inset-x-0 top-[120px] mx-auto flex w-fit max-w-[90%] flex-col items-center px-5 py-2 text-center lg:top-5 ${settings.contrast?'bg-[#141822]':'bg-[#12213aab]'} [clip-path:polygon(10px_0,calc(100%-10px)_0,100%_10px,100%_calc(100%-10px),calc(100%-10px)_100%,10px_100%,0_calc(100%-10px),0_10px)]`}>
        <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[.22em] text-[#ffdf9e]"><span aria-hidden="true" className="text-[9px]">◆</span>{hud.room===4?'Interior':mission.label}<span aria-hidden="true" className="text-[9px]">◆</span></div>
        <h2 className="font-pixel text-[32px] leading-none text-[#fff6df] [text-shadow:2px_2px_0_#162537] sm:text-[41px]">{ROOMS[hud.room].name}</h2>
      </div>

      <div className={`${box} absolute top-4 right-4 flex flex-col items-stretch gap-1 rounded-[5px] p-1.5 sm:top-5 sm:right-6 sm:flex-row sm:p-2`}>
        <span className="flex min-h-8 items-center justify-center gap-1.5 px-1.5 font-pixel text-[24px] leading-none text-[#ffe3a2]" aria-label={`${hud.coins} coins`}><PixelIcon name="coin" size={21}/>{hud.coins}</span>
        <span className="flex min-h-8 items-center justify-center gap-1.5 border-[#565765] px-1.5 font-pixel text-[24px] leading-none text-[#c7f5ff] sm:border-l" aria-label={`${hud.gems} crystals`}><PixelIcon name="gem" size={21}/>{hud.gems}</span>
        <span className="hidden min-h-8 items-center gap-1.5 border-l border-[#565765] px-2 text-sm font-semibold text-[#ffe5a9] xl:flex"><LineIcon name="sun" size={16}/>{hud.room===WORKSHOP?'Indoors':chapter===0?'Daylight':chapter===3?'Sea mist':chapter===4?'Twilight':'Dusk'}</span>
      </div>

      {(hud.message||settings.hints&&hud.prompt||artError)&&<div aria-live="polite" className={`${box} absolute bottom-[135px] left-1/2 z-10 flex max-w-[90%] -translate-x-1/2 items-center gap-2.5 rounded-[4px] px-3 py-2 text-center text-sm font-semibold text-[#fff4d5] sm:bottom-28`}>
        {hud.message||artError&&'Artwork unavailable · basic rendering active'||<><Keycap>{key('interact')}</Keycap>{hud.prompt}</>}
      </div>}

      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
        <div className={`${box} hidden flex-wrap items-center gap-x-4 gap-y-2 rounded-[4px] px-3 py-2.5 md:flex`}>
          <span className="inline-flex items-center gap-1.5 text-sm text-[#edece5]"><Keycap>{key('left')}</Keycap><Keycap>{key('right')}</Keycap> Move</span>
          <span className="inline-flex items-center gap-1.5 text-sm text-[#edece5]"><Keycap>{key('jump')}</Keycap> Jump</span>
          <span className="hidden items-center gap-1.5 text-sm text-[#edece5] lg:inline-flex"><Keycap>{key('sprint')}</Keycap> Sprint</span>
          <span className="hidden items-center gap-1.5 text-sm text-[#edece5] lg:inline-flex"><Keycap>{key('interact')}</Keycap> Interact</span>
          <span className="hidden items-center gap-1.5 text-sm text-[#edece5] xl:inline-flex"><Keycap>{key('power')}</Keycap> Power</span>
        </div>
        <button type="button" onClick={()=>show('journal')} className={`${box} ml-auto flex min-h-[71px] w-full max-w-[315px] items-center gap-3 rounded-[5px] px-3.5 py-2 text-left transition-colors hover:border-[#ffda88]`}>
          <span className="grid size-10 shrink-0 place-items-center rounded-[3px] border border-[#8b6a43] bg-[#382d28]"><PixelIcon name="scroll" size={28}/></span>
          <span className="min-w-0 flex-1"><span className="block font-mono text-xs font-bold uppercase tracking-[.13em] text-[#e5bd72]">Active mission</span><span className="block font-pixel text-[26px] leading-none text-[#fff0ce]">{missionTitle}</span></span>
          <span className="shrink-0 font-mono text-sm text-[#ffde94]">{Math.min(hud.task,targets[chapter])}/{targets[chapter]}</span>
        </button>
      </div>
    </section>
    <div className={`${settings.touch?'flex':'flex md:hidden'} items-center justify-between gap-1 border-t border-[#3c414a] bg-[#1b1e26] px-2 py-2`} aria-label="Touch controls">
      <div className="flex gap-1">{touch('left','Move left','◀')}{touch('up','Climb up','▲')}{touch('down','Crouch or climb down','▼')}{touch('right','Move right','▶')}</div>
      <div className="flex gap-1">{touch('strike','Strike',<PixelIcon name="sword" size={18}/>)}{touch('power','Suit power',<PixelIcon name="bolt" size={18}/>)}{touch('interact','Interact','E')}{touch('jump','Jump','↟')}</div>
    </div>

    <footer className="relative z-10 border-t border-[#64636b] bg-[#191c23] px-4 py-2.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <nav className="flex flex-wrap gap-2" aria-label="Expedition menus">
          {([
            ['pack','Backpack','pack'],['tools','Tools','sword'],['map','World Map','map'],['journal','Journal','journal'],
          ] as [Panel,string,IconName][]).map(([id,label,i])=><button type="button" key={id} className={btn} onClick={()=>show(id)} title={`${label} (${key(id as Action)})`}><PixelIcon name={i} size={22}/><span>{label}</span></button>)}
        </nav>
        <nav className="flex flex-wrap items-center gap-2" aria-label="Crew and quick actions">
          {expanded&&<><button type="button" className={btn} onClick={()=>show('crew')}><span className="flex size-6 items-end overflow-hidden"><Portrait hero={hud.hero} size={24}/></span>Crew</button>
            <button type="button" className={btn} onClick={()=>show('wardrobe')}><PixelIcon name="crate" size={21}/>Wardrobe</button>
            <button type="button" className={btn} onClick={()=>show('suits')}><PixelIcon name="bolt" size={19}/>Suits</button></>}
          <button type="button" className={btn} aria-label={expanded?'Collapse quick actions':'Expand quick actions'} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><span className={expanded?'':'rotate-180'}><LineIcon name="chevron" size={18}/></span></button>
        </nav>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#333741] pt-1.5">
        <p aria-live="polite" className="flex items-center gap-2 font-mono text-xs text-[#c1c7d6]"><span className="size-1.5 bg-[#82c695]"/>{status}</p>
        <div className="flex items-center gap-4">
          {studio&&<button className="min-h-11 text-sm text-[#e2d9c7]" onClick={()=>show('studio')}>Game Studio</button>}
          <button type="button" className="flex min-h-11 items-center gap-1.5 text-sm text-[#e1dfdd] hover:text-[#ffdd86]" onClick={()=>show('controls')}><LineIcon name="keyboard" size={16}/>Controls</button>
        </div>
      </div>
    </footer>

    <dialog ref={dialog} onKeyDown={onDialogKey} onCancel={e=>{e.preventDefault();show(null)}} aria-labelledby="panel-title" className="fixed inset-0 m-auto max-h-[90svh] w-[min(92vw,760px)] max-w-none overflow-y-auto rounded-[7px] border border-[#81735e] bg-[#191d26] p-0 text-[#f4eddf] shadow-[0_24px_100px_#0009,inset_0_0_0_4px_#272b35]">
      {panel&&<div className="p-4 sm:p-6">
        <header className="mb-4 flex items-start justify-between gap-3 border-b border-[#494752] pb-4">
          <div><p className="mb-1 font-mono text-xs font-bold uppercase tracking-[.16em] text-[#d7b777]">JESSE.EXE / Expedition</p><h2 id="panel-title" className={h2}>{panelNames[panel]}</h2></div>
          <button aria-label="Close menu" autoFocus className={btn} onClick={()=>show(null)}><LineIcon name="x"/></button>
        </header>
        {panel==='crew'&&<><div className="grid gap-2 sm:grid-cols-2">{HEROES.map((h,i)=><button key={h.id} aria-pressed={hud.hero===i} className={`${tile(hud.hero===i)} min-h-28 gap-3`} onClick={()=>chooseHero(i)}>
          <span className="grid shrink-0 place-items-end overflow-hidden rounded border border-[#7f715f] bg-[#2a3c50]"><Portrait hero={i} size={77}/></span>
          <span><span className="block font-pixel text-3xl leading-none text-[#ffdeb1]">{h.name}</span><span className="block text-sm text-[#f1c888]">{h.role}</span><span className={`mt-1 block ${detail}`}>{h.trait}</span></span>
        </button>)}</div><p className={`mt-4 ${detail}`}>Each hero keeps their own outfit and suit. Swap at any time.</p></>}
        {panel==='pack'&&<><div className="mb-4 flex gap-4 rounded border border-[#494b59] bg-[#242932] p-3 text-sm"><span className="flex items-center gap-2"><PixelIcon name="coin"/>{hud.coins} coins</span><span className="flex items-center gap-2"><PixelIcon name="gem"/>{hud.gems}/{GEMS.length} memory crystals</span></div>
          <div className="grid gap-3">{FOODS.map((f,i)=><div key={f.name} className="flex flex-wrap items-center gap-3 rounded border border-[#434652] bg-[#242933] p-3"><PixelIcon name={f.icon} size={40}/><div className="flex-1"><p className="font-pixel text-2xl">{f.name} ×{g.save.food[i]}</p><p className={detail}>+{f.heal+(hud.hero===1?8:0)} health · +{f.fill+(hero.food?10:0)} hunger</p></div><button disabled={!g.save.food[i]} className={btn} onClick={()=>{g.eat(i);save();flush()}}>Eat now</button></div>)}</div>
          <p className={`mt-3 ${detail}`}>Food picked up on the trail goes into your pack.</p></>}
        {panel==='tools'&&<><div className="grid gap-2 sm:grid-cols-2">{TOOLS.map((tool,i)=><button key={tool.name} aria-pressed={hud.tool===i} className={tile(hud.tool===i)} onClick={()=>toolButton(i)}><PixelIcon name={tool.icon} size={34}/><span><span className="block font-pixel text-2xl">{tool.name}</span><span className={detail}>{tool.info}</span></span></button>)}</div>
          <button disabled={hud.tool<0} className={`${btn} mt-3`} onClick={()=>toolButton(-1)}>Stow tool <Keycap>{key('stow')}</Keycap></button></>}
        {panel==='map'&&<><div className="relative overflow-hidden rounded-[4px] border border-[#7e8792] bg-[#45798c] bg-[url('/game/valley.png')] bg-cover bg-[position:center_44%] px-3 py-5 sm:px-6 sm:py-8">
          <div className="absolute inset-0 bg-[#12253e40]"/><div className="relative grid grid-cols-2 gap-2 sm:grid-cols-5">
            {chapters.map(c=><button key={c.id} onClick={()=>setMapSelection(c.index)} aria-pressed={mapSelection===c.index} className={`relative flex min-h-24 flex-col items-center justify-center gap-1 rounded border px-1 py-2 text-center shadow-md ${mapSelection===c.index?'border-[#f4d082] bg-[#30261f] text-[#ffe5a9]':'border-[#9b9786] bg-[#151c2ae8] text-[#f5e9cb]'}`}><span className="absolute top-1.5 right-1.5 flex gap-0.5" aria-hidden="true"><i className="size-1 bg-[#ae8860]"/><i className="size-1 bg-[#ae8860]"/><i className={`size-1 ${c.index<=hud.unlocked?'bg-[#9ee99c]':'bg-[#b16a67]'}`}/></span><span className="font-pixel text-[28px] leading-none">{c.index>hud.unlocked?<LineIcon name="lock" size={20}/>:c.seal}</span><span className="font-pixel text-[21px] leading-none">{c.title}</span></button>)}
          </div></div>
          <div className="my-4"><p className="font-mono text-xs uppercase tracking-[.17em] text-[#d7b777]">{chapters[mapSelection].label}</p><h3 className="font-pixel text-3xl text-[#ffe2a5]">{chapters[mapSelection].title}</h3><p className={detail}>{mapSelection>hud.unlocked?'Locked. Complete the previous chapter to open this route.':chapters[mapSelection].lore}</p></div>
          <button className={btn} disabled={mapSelection>hud.unlocked} onClick={()=>go(chapters[mapSelection].room)}>Travel <LineIcon name="arrow" size={17}/></button></>}
        {panel==='journal'&&<><p className={detail}>{mission.lore}</p>
          <div className="my-4 rounded border border-[#665b4c] bg-[#302b2b] p-4"><p className="font-pixel text-3xl text-[#ffdf9e]">{missionTitle}</p><p className={detail}>{missionHint}</p><p className="mt-2 font-mono text-sm text-[#ffda8a]">{Math.min(hud.task,targets[chapter])} / {targets[chapter]} completed</p></div>
          <div className="grid gap-2 sm:grid-cols-2">{chapters.map(c=><div className="flex items-center justify-between gap-2 rounded border border-[#414655] p-3 text-sm" key={c.id}><span>{c.title}</span><span className={gold}>{c.index<hud.unlocked||c.index===4&&hud.dispatched?'Complete':c.index===hud.unlocked?'In progress':'Locked'}</span></div>)}</div>
          <p className="mt-4 flex items-center gap-2 text-sm"><PixelIcon name="gem"/>{hud.gems} of {GEMS.length} memories discovered</p></>}
        {(panel==='wardrobe'||panel==='suits'||panel==='studio')&&<div className="grid gap-4 sm:grid-cols-[185px_1fr]">
          <ActorPreview art={art} hero={panel==='studio'?inspect.hero:hud.hero} kit={g.save.kit[panel==='studio'?inspect.hero:hud.hero]} inspect={panel==='studio'?inspect:undefined} reduced={settings.motion}/>
          {panel==='wardrobe'&&<div className="grid gap-3">
            <MenuChoices title="Outfit" list={OUTFITS} current={kit.outfit} choose={i=>tuneKit({outfit:i})}/>
            <MenuChoices title="Colorway" list={DYES.map(d=>d.name)} current={kit.dye} choose={i=>tuneKit({dye:i})}/>
            <MenuChoices title="Headwear" list={GEAR} current={kit.gear} choose={i=>tuneKit({gear:i})}/>
            <button className={`${btn} w-fit`} onClick={()=>tuneKit({outfit:0,dye:hero.dye,gear:0})}>Restore outfit defaults</button>
          </div>}
          {panel==='suits'&&<div className="grid gap-2">{POWERS[hud.hero].map((p,i)=><button key={p.id} className={tile(kit.suit===i)} aria-pressed={kit.suit===i} onClick={()=>tuneKit({suit:i})}><span className="grid size-8 shrink-0 place-items-center rounded border border-[#6b6a72] bg-[#171b24]"><PixelIcon name="bolt" size={19}/></span><span><span className="block font-pixel text-2xl" style={{color:p.color}}>{p.name}</span><span className={detail}>{p.note}</span></span></button>)}<p className={detail}>Activate with <Keycap>{key('power')}</Keycap>. Suit powers consume energy.</p></div>}
          {panel==='studio'&&<div className="grid gap-2 text-sm">
            <MenuChoices title="Hero" list={HEROES.map(h=>h.name)} current={inspect.hero} choose={hero=>setInspect(s=>({...s,hero}))}/>
            <label className="flex items-center gap-3">Frame <input aria-label="Animation frame" className="min-h-11 flex-1" type="range" min="0" max="55" value={inspect.frame} onChange={e=>setInspect(s=>({...s,frame:Number(e.target.value)}))}/>{inspect.frame}</label>
            <MenuChoices title="State" list={['Idle','Run','Airborne','Climb','Swim']} current={[0,8,16,32,40].indexOf(inspect.frame)} choose={i=>setInspect(s=>({...s,frame:[0,8,16,32,40][i]}))}/>
            <MenuChoices title="Playback" list={['Still','Slow','Normal']} current={[0,4,10].indexOf(inspect.rate)} choose={i=>setInspect(s=>({...s,rate:[0,4,10][i]}))}/>
            <button className={btn} onClick={()=>setInspect(s=>({...s,direction:-s.direction}))}>Flip preview</button>
            <button className={btn} aria-pressed={inspect.anchors} onClick={()=>setInspect(s=>({...s,anchors:!s.anchors}))}>Attachment anchors</button>
            <p className={detail}>{art?'Atlas loaded · 56 cells per hero':'Atlas not loaded'} · {diagnostic.fps||'—'} fps · render {diagnostic.render.toFixed(2)} ms · update {diagnostic.update.toFixed(2)} ms · {diagnostic.entities} entities (preview while paused).</p>
          </div>}
        </div>}
        {panel==='controls'&&<><p className={`mb-3 ${detail}`}>Use the arrow keys or the bindings below. On ladders, hold Up or Down to climb and Jump to dismount. Hold Jump as you press Down in the air for a ground strike.</p>
          <div className="grid gap-2 sm:grid-cols-2">{ACTIONS.map((a,i)=><div key={a} className="flex min-h-11 items-center justify-between gap-2 rounded border border-[#424651] px-2.5 py-1.5 text-sm"><span>{LABELS[i]}</span><div className="flex gap-1"><Keycap>{key(a)}</Keycap>{settings.pad[i]>=0&&<Keycap>{PAD_NAMES[settings.pad[i]]}</Keycap>}</div></div>)}</div>
          <button className={`${btn} mt-3`} onClick={()=>show('settings')}>Remap in settings <LineIcon name="arrow" size={16}/></button></>}
        {panel==='settings'&&<div className="grid gap-4">
          <label className="flex min-h-11 flex-wrap items-center gap-3 text-sm">Effects volume <input aria-label="Effects volume" className="min-h-11 min-w-24 flex-1 accent-[#edba66]" type="range" value={settings.volume} onChange={e=>applySettings({volume:Number(e.target.value)})}/><span>{settings.volume}%</span></label>
          <div className="grid gap-2 sm:grid-cols-2">
            {([['muted','Mute audio'],['motion','Reduced motion'],['hints','Context hints'],['assist','Traversal & damage assist'],['contrast','High-contrast location sign'],['touch','Always show touch controls']] as const).map(([id,label])=><label key={id} className="flex min-h-11 items-center gap-3 rounded border border-[#484b56] bg-[#242831] px-3 text-sm"><input type="checkbox" className="size-5 accent-[#edba66]" checked={settings[id]} onChange={e=>applySettings({[id]:e.target.checked})}/>{label}</label>)}
          </div>
          <details className="rounded border border-[#484b56] p-3"><summary className="min-h-11 cursor-pointer text-sm font-semibold">Keyboard and gamepad bindings</summary>
            <div className="grid gap-2 sm:grid-cols-2">{ACTIONS.map((a,i)=><div key={a} className="flex min-h-11 items-center justify-between gap-2 text-sm"><span>{LABELS[i]}</span>
              <button className={btn} onClick={()=>{remapRef.current=i;setRemap(i)}}>{remap===i?'Press a key':key(a)}</button>
              <select aria-label={`${LABELS[i]} gamepad binding`} className="min-h-11 w-[66px] rounded border border-[#686971] bg-[#1b1e25] p-1" value={settings.pad[i]} onChange={e=>{const pad=[...settings.pad];pad[i]=Number(e.target.value);applySettings({pad})}}><option value={-1}>Off</option>{PAD_NAMES.map((b,j)=><option key={b} value={j}>{b}</option>)}</select>
            </div>)}</div>
            <button className={`${btn} mt-3`} onClick={()=>applySettings({keys:[...KEYS],pad:defaultPad()})}>Restore default bindings</button>
          </details>
          <section className="rounded border border-[#484b56] p-3" aria-label="Save and backups">
            <h3 className="font-pixel text-[28px] text-[#ffdf9e]">Save & recovery</h3><p className={detail}>Your progress is saved in this browser. Export a file to keep your own copy, or create an online backup with a private recovery code.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={btn} onClick={download}>Export save</button>
              <label className={`${btn} relative cursor-pointer`}>Import file<input type="file" accept=".json,application/json" className="absolute inset-0 w-full cursor-pointer opacity-0" aria-label="Import save file" onChange={async e=>{
                const f=e.currentTarget.files?.[0];e.currentTarget.value=''
                if(!f||f.size>128000){setSyncText('Select a compatible save file under 128 KB.');return}
                try{const s=validateSave(JSON.parse(await f.text()));if(s){setRestore(s);setSyncText('Review replacement below.')}else setSyncText('Not a compatible expedition save.')}catch{setSyncText('This file is not valid JSON.')}
              }}/></label>
              <button className={btn} disabled={busy} onClick={async()=>{
                setBusy(true);setSyncText('')
                try{const result=await createBackup(g.save);setSyncText(result.ok?`Private code: ${result.code} — keep a copy somewhere safe.`:result.message)}catch{setSyncText('Online backup unavailable. Your local save has not changed.')}finally{setBusy(false)}
              }}>Create online backup</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2"><input className="min-h-11 min-w-36 flex-1 rounded border border-[#656673] bg-[#11161f] px-3 text-sm placeholder:text-[#aeb7c6]" value={code} onChange={e=>setCode(e.target.value)} aria-label="Recovery code" placeholder="Recovery code" maxLength={40}/><button className={btn} disabled={busy||!code.trim()} onClick={async()=>{
              setBusy(true);setSyncText('')
              try{const result=await retrieveBackup(code.trim());if(result.ok)setRestore(result.save);else setSyncText(result.message)}catch{setSyncText('Could not reach backup service.')}finally{setBusy(false)}
            }}>Find backup</button></div>
            {syncText&&<p role="status" className="mt-2 text-sm break-all text-[#f2d698]">{syncText}</p>}
            {restore&&<div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-[#b28b59] p-3 text-sm"><span className="basis-full">Replace current progress with this {ROOMS[restore.room].name} save? The previous save remains in recovery storage.</span><button className={btn} onClick={()=>restoreSave(restore)}>Replace progress</button><button className={btn} onClick={()=>setRestore(null)}>Cancel</button></div>}
          </section>
          {reset?<div className="flex flex-wrap items-center gap-2"><p className="w-full text-sm">Start over? This replaces your current expedition. Export a copy first to keep it.</p><button className={btn} onClick={()=>restoreSave(newSave())}>Confirm new expedition</button><button className={btn} onClick={()=>setReset(false)}>Cancel</button></div>:<button className={`${btn} w-fit`} onClick={()=>setReset(true)}>Start a new expedition</button>}
        </div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#444751] pt-3"><span className="flex items-center gap-2 text-sm text-[#c4c7d1]"><Keycap>Esc</Keycap> Back</span><button className={btn} onClick={()=>{show(null);jump()}}>Return to expedition <LineIcon name="arrow" size={17}/></button></div>
      </div>}
    </dialog>
    <span hidden={true}>{revision}</span>
  </main>
}

function MenuChoices({title,list,current,choose}:{title:string;list:readonly string[];current:number;choose:(i:number)=>void}){
  return <fieldset><legend className="mb-1.5 text-sm font-semibold text-[#e4ca95]">{title}</legend><div className="flex flex-wrap gap-1.5">
    {list.map((v,i)=><button key={v} className={`${btn} ${current===i?'!border-[#efbe6f] !bg-[#46392d]':''}`} aria-pressed={current===i} onClick={()=>choose(i)}>{v}</button>)}
  </div></fieldset>
}
function ActorPreview({art,hero,kit,inspect,reduced}:{art:Awaited<ReturnType<typeof loadArt>>|undefined;hero:number;kit:Save['kit'][number];inspect?:{frame:number;direction:number;rate:number;anchors:boolean};reduced:boolean}){
  const cv=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=cv.current?.getContext('2d')
    if(!ctx)return
    let handle=0,start=0
    const render=(t:number)=>{
      if(!start)start=t
      ctx.clearRect(0,0,160,150)
      ctx.fillStyle='#23273b';ctx.fillRect(22,131,116,6)
      ctx.fillStyle='#776255';ctx.fillRect(23,131,114,2)
      const frame=inspect?inspect.rate?(inspect.frame+Math.floor((t-start)*inspect.rate/1000)%8)%56:inspect.frame:reduced?0:Math.floor((t-start)/190)%4
      drawActor(ctx,art,hero,kit,frame,80,130,inspect?.direction??1,2.3,POWERS[hero][kit.suit].color,-1,inspect?.anchors)
      if(inspect?.rate||!inspect&&!reduced)handle=requestAnimationFrame(render)
    }
    handle=requestAnimationFrame(render);return ()=>cancelAnimationFrame(handle)
  },[art,hero,kit.dye,kit.gear,kit.outfit,kit.suit,inspect,reduced])
  return <div className="grid content-center justify-items-center rounded border border-[#5e5c6c] bg-[radial-gradient(ellipse_at_center,#51526c,#272b3e_73%)] px-3 py-2"><canvas ref={cv} width={160} height={150} className="w-40 max-w-full [image-rendering:pixelated]" aria-label={`${HEROES[hero].name} animated outfit preview`}/><p className="font-pixel text-[26px] leading-none text-[#ffe1ab]">{HEROES[hero].name}</p></div>
}
