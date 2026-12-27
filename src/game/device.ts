import { ACTIONS, PAD, type Action } from './catalog.ts'
import type { Settings } from './save.ts'
import type { Input, Sound } from './sim.ts'

const arrows:Record<string,Action>={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',ShiftRight:'sprint'}
export class Devices {
  keys=new Set<string>()
  touch=new Map<number,Action>()
  previous=new Set<Action>()
  queued=new Set<Action>()
  padPrevious=new Set<number>()
  padNow:Gamepad|null=null
  aim:[number,number]|undefined
  input:Input={held:new Set(),pressed:new Set()}
  clear(){this.keys.clear();this.touch.clear();this.previous.clear();this.queued.clear();this.aim=undefined}
  key(code:string,s:Settings){return ACTIONS[s.keys.indexOf(code)]??arrows[code]}
  sample(s:Settings){
    const input=this.input;input.held.clear();input.pressed.clear();input.aim=this.aim
    for(const key of this.keys){const action=this.key(key,s);if(action)input.held.add(action)}
    for(const a of this.touch.values())input.held.add(a)
    this.padNow=navigator.getGamepads?.().find(p=>p?.connected)??null
    if(this.padNow){
      const axes=this.padNow.axes
      if(axes[0]>.31)input.held.add('right');if(axes[0]<-.31)input.held.add('left')
      if(axes[1]>.39)input.held.add('down');if(axes[1]<-.39)input.held.add('up')
      ACTIONS.forEach((a,i)=>{if(this.padNow?.buttons[s.pad[i]]?.pressed)input.held.add(a)})
    }
    for(const action of input.held)if(!this.previous.has(action))input.pressed.add(action)
    for(const action of this.queued)input.pressed.add(action)
    this.queued.clear()
    this.previous.clear();for(const action of input.held)this.previous.add(action)
    return input
  }
  menu(s:Settings){
    const pad=navigator.getGamepads?.().find(p=>p?.connected)
    if(!pad){this.padPrevious.clear();return}
    const now=new Set(pad.buttons.flatMap((b,i)=>b.pressed?[i]:[]))
    for(const [axis,index] of [[pad.axes[0],0],[pad.axes[1],1]]){
      if(Math.abs(axis)>.48)now.add(index===0?axis>0?15:14:axis>0?13:12)
    }
    for(const btn of now){
      if(this.padPrevious.has(btn))continue
      const key=btn===1||btn===s.pad[ACTIONS.indexOf('pause')]?'Escape':btn===0?'Enter':btn===12?'ArrowUp':btn===13?'ArrowDown':btn===14?'ArrowLeft':btn===15?'ArrowRight':''
      if(key)document.activeElement?.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
    }
    this.padPrevious=now
  }
  pause(){this.clear();this.padPrevious=new Set(this.padNow?.buttons.flatMap((b,i)=>b.pressed?[i]:[])??[])}
}
type Cue=[number,number,number,OscillatorType,number]
const cues:Record<Sound,Cue>={
  jump:[240,540,.12,'triangle',.16],land:[90,60,.08,'triangle',.12],coin:[620,1280,.16,'sine',.13],
  power:[460,840,.18,'triangle',.14],hit:[150,58,.08,'triangle',.19],hurt:[248,85,.19,'sawtooth',.13],
  open:[400,720,.24,'sine',.15],finish:[320,1280,.62,'triangle',.15],step:[153,85,.048,'triangle',.052],
}
export class AudioBus {
  audio:AudioContext|undefined
  volume=.55;muted=false;active=0
  unlock(){
    try{this.audio??=new AudioContext();if(this.audio.state==='suspended')void this.audio.resume().catch(()=>{})}catch{}
  }
  play(event:Sound,hero:number){
    const a=this.audio
    if(this.muted||!this.volume||!a||a.state!=='running'||this.active>=8)return
    const [f1,f2,duration,type,strength]=cues[event]
    const pitch=(event==='jump'||event==='land'||event==='step')?[1,.86,1.17,1.31][hero]:1
    const start=a.currentTime,osc=a.createOscillator(),gain=a.createGain()
    osc.type=type;osc.frequency.setValueAtTime(f1*pitch,start);osc.frequency.exponentialRampToValueAtTime(f2*pitch,start+duration)
    gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0015,strength*this.volume),start+.012)
    gain.gain.exponentialRampToValueAtTime(.001,start+duration)
    osc.connect(gain);gain.connect(a.destination);this.active++;osc.onended=()=>{this.active--;gain.disconnect();osc.disconnect()}
    osc.start(start);osc.stop(start+duration+.01)
  }
  close(){if(this.audio)void this.audio.close().catch(()=>{});this.audio=undefined}
}
export const defaultPad=()=>[...PAD]
