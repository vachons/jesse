import { HEROES, POWERS, FOODS, approach, clamp, type Action, type Power } from './catalog.ts'
import { CHAPTER_ROOMS, ROOMS, SIGNALS, STEP, TRANSIT, WORKSHOP, chapterForRoom, platforms, type Spot } from './world.ts'
import { newSave, type Save } from './save.ts'
import { Lift, LIFT_GROUND } from './lift.ts'

export type Input={held:Set<Action>;pressed:Set<Action>;aim?:[number,number]}
type Foe={x:number;y:number;home:number;range:number;kind:'spider'|'wolf'|'sentry';hp:number;dir:number;phase:number;stun:number;flash:number;push:number}
type Shot={x:number;y:number;vx:number;vy:number;t:number;color:string;power:Power|'tool'|'enemy'}
type Fx={x:number;y:number;t:number;max:number;color:string;kind:'ring'|'spark'|'slash'}
export type Sound='jump'|'land'|'coin'|'power'|'hit'|'hurt'|'open'|'finish'|'step'

export class Game {
  save:Save
  x=235; y=329; px=235;py=329; vx=0;vy=0; facing=1; time=0
  ground=-1; climb=-1; climbPhase=0; coyote=0; buffer=0; land=0; attack=0; fire=0; ability=0; hurt=0; dash=0; crouch=false; push=false; swim=false
  hp=100;energy=100;hunger=100; camera=0; look=0;width=768; tick=0
  foes:Foe[]=[]; shots:Shot[]=[]; effects:Fx[]=[]; have=new Set<string>()
  gate=0; plate=false; crate=-100; crateY=0
  reveal=0; plant=0; plantX=0;plantY=0; signal=0; transition=0; target=-1
  torch=false;aim=0; distance=0; message='';msgTimer=0; nearby:Spot|undefined
  dirty=false; event:((s:Sound)=>void)|undefined
  lift:Lift|undefined
  constructor(save:Save=newSave()){
    this.save=save;this.have=new Set(save.collected);this.arrive(save.room,save.checkpoint)
  }
  get room(){return ROOMS[this.save.room]}
  get hero(){return HEROES[this.save.hero]}
  get kit(){return this.save.kit[this.save.hero]}
  get power(){return POWERS[this.save.hero][this.kit.suit]}
  get plateOpen(){return this.plate||this.have.has('pass-switch')}
  get progress(){return this.save.room===TRANSIT?SIGNALS.filter(id=>this.have.has(id)).length+Number(this.have.has('transit-dispatch')):this.save.room===0||this.save.room===WORKSHOP?(this.save.unlocked>0?1:0):this.save.room===1?Number(this.have.has('bell-i'))+Number(this.have.has('bell-ii')):this.save.room===2?[0,1,2].filter(i=>this.have.has(`relay-${['i','ii','iii'][i]}`)).length:Number(this.save.finished)}
  get canExit(){return this.save.room===0?this.plateOpen||this.x>this.room.gate! : this.save.room===1?this.progress>=2 : this.save.room===2?this.progress>=3 && this.foes.filter(f=>f.kind==='sentry').every(f=>f.hp<=0):this.save.room===3&&this.save.finished}
  get liftPrompt(){return this.ground===LIFT_GROUND&&this.lift?(this.lift.moving?'Lift in transit':'Ride lift · Down + interact to descend'):''}
  arrive(room:number, checkpoint?:number, returnDoor=false){
    this.save.room=room
    if(room!==WORKSHOP)this.save.unlocked=Math.max(this.save.unlocked,chapterForRoom(room))
    this.save.checkpoint=checkpoint??this.room.spots.find(s=>s.kind==='flag'&&this.have.has(s.id))?.x??this.room.spawn[0]
    this.x=returnDoor?1076:this.save.checkpoint
    const height=this.room.spots.find(s=>s.kind==='flag'&&s.x===this.save.checkpoint)?.y??this.room.spawn[1]
    const surface=this.room.tiles.find(t=>this.x>=t.x&&this.x<t.x+t.w&&(returnDoor||t.y===height))
    this.y=surface?.y??height;this.px=this.x;this.py=this.y
    this.vx=0;this.vy=0;this.climb=-1;this.ground=this.room.tiles.indexOf(surface!);this.swim=false
    this.coyote=0;this.buffer=0;this.dash=0;this.attack=0;this.fire=0;this.ability=0;this.land=0
    this.crate=this.room.crate??-100;this.crateY=336;this.gate=0;this.plate=false
    this.foes=this.room.foes.map(([x,y,range,kind],i)=>({x,y,home:x,range,kind,hp:this.have.has(`foe-${room}-${i}`)?0:kind==='sentry'?4:kind==='wolf'?3:2,dir:-1,phase:0,stun:0,flash:0,push:0}))
    this.effects=[];this.shots=[];this.reveal=0;this.plant=0;this.signal=0;this.nearby=undefined
    this.camera=clamp(this.x-this.width*.35,0,Math.max(0,this.room.length-this.width))
    this.look=0;this.dirty=true
    this.lift=this.room.lift?new Lift(this.room.lift):undefined
  }
  travel(room:number){
    if(!CHAPTER_ROOMS.some((id,index)=>id===room&&index<=this.save.unlocked))return false
    this.arrive(room);this.transition=0;this.target=-1;this.msg(this.room.name);return true
  }
  replace(save:Save){this.save=save;this.have=new Set(save.collected);this.arrive(save.room,save.checkpoint);this.hp=100;this.hunger=100;this.energy=100}
  respawn(){
    this.arrive(this.save.room,this.save.checkpoint)
    this.hp=100;this.energy=100;this.hunger=Math.max(this.hunger,50);this.hurt=1
    this.msg('Back at the trail marker')
  }
  msg(text:string){this.message=text;this.msgTimer=2.8}
  effect(x:number,y:number,color:string,kind:Fx['kind']='ring',t=.4){
    if(this.effects.length<45)this.effects.push({x,y,t,max:t,color,kind})
  }
  claim(id:string){
    if(this.have.has(id))return false
    this.have.add(id);this.save.collected=[...this.have];this.dirty=true;return true
  }
  eat(index:number){
    if(!this.save.food[index]||!FOODS[index])return false
    this.save.food[index]--;this.hp=Math.min(100,this.hp+FOODS[index].heal+(this.save.hero===1?8:0))
    this.hunger=Math.min(100,this.hunger+FOODS[index].fill+(this.hero.food?10:0))
    this.dirty=true;this.msg(`Ate ${FOODS[index].name.toLowerCase()}`);this.event?.('open');return true
  }
  interact(s=this.nearby){
    if(!s||this.transition)return
    switch(s.kind){
      case 'flag':
        this.claim(s.id);this.save.checkpoint=s.x;this.hp=100;this.energy=100;this.dirty=true;this.msg('Checkpoint saved');break
      case 'chest':
        if(!this.claim(s.id))return
        this.save.coins+=12;this.save.food[1]++;this.effect(s.x,s.y-28,'#ffd564','spark',.7);this.msg('Trunk opened · +12 coins · Hearth bread');break
      case 'apple':case 'bread':
        if(!this.claim(s.id))return
        this.save.food[s.kind==='apple'?0:1]++;this.msg(s.kind==='apple'?'Orchard apple packed':'Hearth bread packed');break
      case 'switch':
        if(this.claim(s.id))this.msg('Trail gate raised');break
      case 'bell':
        if(!this.claim(s.id))return
        this.effect(s.x,s.y-42,'#ffce75','ring',.85);this.msg('A sky bell rings across the valley');break
      case 'relays':
        if(s.order!==this.progress){this.msg('The relays must be tuned in order');return}
        if(!this.claim(s.id))return
        this.effect(s.x,s.y-35,'#76ffff');this.msg('Prism relay tuned');break
      case 'beacon':
        if(!this.claim(s.id))return
        this.save.finished=true;this.save.unlocked=Math.max(this.save.unlocked,chapterForRoom(TRANSIT));this.effect(s.x,s.y-66,'#fff8bf','ring',1.4);this.msg('Beacon restored · Transit route unlocked');this.event?.('finish');return
      case 'lift-call':
        if(this.lift?.call(s.order??0))this.msg('Lift called')
        else this.msg(this.lift?.moving?'Lift in transit':'Lift at this landing')
        break
      case 'signal':
        if(!this.claim(s.id))return
        this.effect(s.x,s.y-35,'#ffc982');this.msg(`${this.progress} of ${SIGNALS.length} signals aligned`);break
      case 'dispatch':
        if(this.progress<SIGNALS.length){this.msg('Align the yard, bridge and spire signals first');return}
        if(!this.claim(s.id))return
        this.effect(s.x,s.y-50,'#a2ffde','ring',1.2);this.msg('Line reopened · Transit Loop complete');this.event?.('finish');return
      case 'door': this.target=s.target??0;this.transition=.38;break
      case 'exit':
        if(!this.canExit){this.msg(this.save.room===2?'Tune all relays and defeat the sentries':'Complete the trail objective first');return}
        this.target=s.target??0;this.transition=.38;break
      case 'soil':case 'rock':
        if(this.save.tool!==(s.kind==='soil'?2:1)){this.msg(s.kind==='soil'?'Equip the shovel to dig here':'Equip the pickaxe to break this rock');return}
        this.breakSpot(s);break
      default:return
    }
    this.event?.('open')
  }
  breakSpot(s:Spot){
    if(this.claim(s.id)){this.save.coins+=6;this.effect(s.x,s.y-8,'#fcd074','spark');this.msg('Buried cache · +6 coins')}
  }
  hitFoe(f:Foe,damage:number,force:number,stun=.4){
    if(!f.hp)return
    f.hp=Math.max(0,f.hp-damage);f.stun=stun;f.push=force;f.flash=.18
    this.effect(f.x,f.y-15,f.hp?'#ffe39a':'#e6aa58','spark')
    if(!f.hp&&this.save.room!==4){
      const id=`foe-${this.save.room}-${this.foes.indexOf(f)}`
      if(this.claim(id)) this.save.coins+=3
    }
    this.event?.('hit')
  }
  damage(d:number,dir:number){
    if(this.hurt>0||this.dash>0)return
    this.hp=Math.max(0,this.hp-d*(this.save.settings.assist?.45:1))
    this.hurt=.9;this.vx=dir*150;this.vy=-125;this.ground=-1;this.climb=-1
    this.event?.('hurt')
    if(!this.hp)this.respawn()
  }
  shoot(power:Shot['power'],color:string,v:number,angle:number){
    if(this.shots.length<38)this.shots.push({x:this.x+Math.cos(angle)*18,y:this.y-this.hero.height*.52+Math.sin(angle)*10,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,t:1.22,color,power})
  }
  cast(){
    if(this.ability>0||this.energy<17)return
    const {id,color}=this.power
    this.energy-=17;this.ability=.52;this.fire=.24;this.event?.('power');this.effect(this.x,this.y-21,color)
    if(id==='light'||id==='note'||id==='sniff')this.reveal=12
    if(id==='meal'||id==='charm')this.hp=Math.min(100,this.hp+(id==='meal'?15:12))
    if(id==='bounce'){this.vy=-300;this.ground=-1;this.climb=-1}
    if(id==='dash'){this.dash=.22;this.climb=-1;this.vy=0;return}
    if(id==='seed'){this.plant=7;this.plantX=this.x+this.facing*55-35;this.plantY=this.y-49}
    if(id==='sound'||id==='charm'||id==='sniff'){
      this.foes.forEach(f=>{if(Math.abs(f.x-this.x)<120&&Math.abs(f.y-this.y)<70)this.hitFoe(f,id==='sound'?1:0,Math.sign(f.x-this.x)*(id==='sound'?130:0),2)})
      if(id==='sound')this.room.spots.filter(s=>s.kind==='switch'&&Math.abs(s.x-this.x)<112).forEach(s=>this.interact(s))
    }else this.shoot(id,color,id==='bark'?420:id==='spark'?230:310,this.aim)
  }
  step(input:Input){
    const dt=STEP,held=input.held,pressed=input.pressed,h=this.hero
    this.time+=dt;this.tick++;this.px=this.x;this.py=this.y
    this.msgTimer=Math.max(0,this.msgTimer-dt)
    if(this.transition>0){
      this.transition=Math.max(0,this.transition-dt)
      if(this.transition<=.19&&this.target>=0){
        const from=this.save.room,to=this.target;this.target=-1
        this.arrive(to,undefined,from===4&&to===0);this.msg(this.room.name)
      }
      return
    }
    this.land=Math.max(0,this.land-dt);this.attack=Math.max(0,this.attack-dt);this.fire=Math.max(0,this.fire-dt)
    this.ability=Math.max(0,this.ability-dt);this.hurt=Math.max(0,this.hurt-dt);this.dash=Math.max(0,this.dash-dt)
    this.reveal=Math.max(0,this.reveal-dt);this.plant=Math.max(0,this.plant-dt)
    const dx=Number(held.has('right'))-Number(held.has('left'))
    const dy=Number(held.has('down'))-Number(held.has('up'))
    if(dx)this.facing=dx
    this.aim=input.aim?Math.atan2(input.aim[1]-(this.y-h.height*.52),input.aim[0]-this.x):this.facing===1?0:Math.PI
    if(input.aim&&(pressed.has('fire')||pressed.has('power')))this.facing=Math.cos(this.aim)>=0?1:-1
    this.crouch=dy>0&&this.ground>=0;this.push=false
    this.buffer=pressed.has('jump')?(this.save.settings.assist?.19:.13):Math.max(0,this.buffer-dt)
    this.coyote=this.ground>=0?(this.save.settings.assist?.17:.105):Math.max(0,this.coyote-dt)
    const sprint=held.has('sprint')&&dx!==0&&this.energy>4&&!this.crouch
    this.energy=clamp(this.energy+dt*(sprint?-6:16),0,100)
    if(dx!==0)this.hunger=Math.max(0,this.hunger-dt*(this.save.settings.assist?.2:.58))
    if(this.ground>=0){
      if(this.ground===LIFT_GROUND&&this.lift)this.y=this.lift.y
      const tile=this.room.tiles[this.ground]
      if(tile&&(tile.dx||tile.dy)){
        const old=platforms(tile,this.time-dt), now=platforms(tile,this.time)
        this.x+=now.x-old.x;this.y=now.y
      }
    }
    if(pressed.has('power'))this.cast()
    if((pressed.has('fire')||held.has('fire'))&&this.fire===0&&this.energy>=7){
      this.energy-=7;this.fire=.32;this.shoot('tool','#aeefff',375,this.aim);this.event?.('power')
    }
    if(pressed.has('strike')&&!this.attack){
      this.attack=.26
      if(this.save.tool===3){this.torch=!this.torch;this.event?.('open')}
      else{
        this.effect(this.x+this.facing*21,this.y-h.height*.46,'#fff2bc','slash',.21)
        this.foes.forEach(f=>{if(f.hp&&Math.abs(f.x-this.x-this.facing*20)<32&&Math.abs(f.y-this.y)<33)this.hitFoe(f,this.save.tool===0?2:1,this.facing*100)})
        this.room.spots.forEach(s=>{if(Math.abs(s.x-this.x)<36&&Math.abs(s.y-this.y)<22&&((s.kind==='rock'&&this.save.tool===1)||(s.kind==='soil'&&this.save.tool===2)))this.breakSpot(s)})
        this.event?.('hit')
      }
    }
    const ladder=this.room.ladder.findIndex(([x,top,bottom])=>Math.abs(x-this.x)<15&&this.y>=top-1&&this.y<=bottom+3)
    if(this.climb<0&&ladder>=0&&dy&&!(dy>0&&this.y>=this.room.ladder[ladder][2]-1)&&!(dy<0&&this.y<this.room.ladder[ladder][1]+1)){
      this.climb=ladder;this.vy=0;this.vx=0;this.ground=-1;this.climbPhase=0
    }
    if(this.climb>=0){
      const [x,top,bottom]=this.room.ladder[this.climb]
      this.x=approach(this.x,x,300*dt)
      const vy=dy*(this.save.hero===0?89:this.save.hero===3?68:81)
      this.y=clamp(this.y+vy*dt,top,bottom)
      this.climbPhase=(this.climbPhase-vy*dt*.48+800)%8
      if(this.buffer>0){
        this.buffer=0;this.climb=-1;this.vy=-h.jump*.83;this.vx=dx*115;this.event?.('jump')
      }else if(dy<0&&this.y<=top||dy>0&&this.y>=bottom){
        this.climb=-1;this.vy=0;this.y-=.2
      }
    }
    if(this.climb<0){
      const water=this.save.room===3?380:9999
      this.swim=this.y>water+9
      if(this.buffer>0&&(this.coyote>0||this.swim&&this.y<water+22)){
        this.vy=-(this.swim?270:h.jump);this.buffer=0;this.coyote=0;this.ground=-1;this.event?.('jump')
      }
      const slam=dy>0&&this.ground<0&&!this.swim&&this.vy>20&&held.has('jump')
      if(slam)this.vy=Math.max(450,this.vy)
      const target=dx*h.speed*(this.crouch?.45:sprint?1.52:1)*(this.hunger===0?.85:1)*(this.swim?.63:1)
      this.vx=this.dash>0?this.facing*440:approach(this.vx,target,(this.ground>=0?(dx?1250:1550):650)*dt)
      let nextX=clamp(this.x+this.vx*dt,20,this.room.length-20)
      if(this.room.crate!==undefined&&Math.abs(this.y-this.crateY)<20&&dy<=0){
        if(Math.abs(nextX-this.crate)<25&&(this.x-this.crate)*dx<0){
          this.crate=clamp(this.crate+dx*(sprint?105:65)*dt,this.room.crate-70,this.room.plate??this.room.crate+135)
          nextX=this.crate-dx*25;this.push=true
        }
      }
      this.plate=this.room.plate!==undefined&&Math.abs(this.crate-this.room.plate)<17
      const gate=this.room.gate
      // A hero already in the doorway delays closing; someone blocked outside
      // its contact edge must not be counted as occupying the doorway.
      const safe=gate!==undefined&&this.gate>=.92&&Math.abs(this.x-gate)<14&&this.y>239
      this.gate=approach(this.gate,this.plateOpen||safe?1:0,dt*3.6)
      if(gate!==undefined&&this.gate<.92&&this.y>239&&Math.abs(nextX-gate)<14)nextX=this.x<gate?gate-14:gate+14
      // Thick ledges collide at the sides below their grass lip.
      for(const t of this.room.tiles){
        if(t.kind==='deck'||t.kind==='secret'||this.y<=t.y+1||this.y>t.y+t.h+27)continue
        if(nextX+9>t.x&&nextX-9<t.x+t.w){
          if(this.x<=t.x)nextX=t.x-9
          else if(this.x>=t.x+t.w)nextX=t.x+t.w+9
        }
      }
      this.x=nextX
      const oldY=this.y
      const gravity=this.swim?(this.y>water+12?-420:150):this.vy<0&&!held.has('jump')?1660:1030
      this.vy=this.dash>0?0:clamp(this.vy+gravity*dt,this.swim?-108:-525,this.swim?83:620)
      this.y+=this.vy*dt;this.ground=-1
      for(let i=0;i<this.room.tiles.length;i++){
        const t=this.room.tiles[i],pos=platforms(t,this.time)
        if(t.kind==='secret'&&!this.reveal&&!this.torch)continue
        if(this.vy>=0&&oldY<=pos.y+3&&this.y>=pos.y&&this.x+9>pos.x&&this.x-9<pos.x+t.w){
          if(this.vy>105){this.land=.12;this.effect(this.x,pos.y-2,'#dfc693','spark',.25);this.event?.('land')}
          if(slam){
            this.effect(this.x,pos.y-3,'#ffe0a1','ring')
            for(const f of this.foes)if(Math.abs(f.y-pos.y)<24&&Math.abs(f.x-this.x)<43)this.hitFoe(f,2,Math.sign(f.x-this.x)*145)
          }
          const impact=this.vy
          this.y=pos.y;this.vy=0;this.ground=i
          if(impact>550&&h.id!=='nova'&&!this.save.settings.assist)this.damage(9,0)
        }
      }
      if(this.plant>0&&this.vy>=0&&oldY<=this.plantY&&this.y>=this.plantY&&this.x>this.plantX-8&&this.x<this.plantX+78){
        this.y=this.plantY;this.vy=0;this.ground=99
      }
      if(this.lift&&this.vy>=0&&oldY<=this.lift.y+3&&this.y>=this.lift.y&&this.lift.contains(this.x)){
        this.y=this.lift.y;this.vy=0;this.ground=LIFT_GROUND
      }
      this.distance+=Math.abs(this.x-this.px)
      if(dx&&this.ground>=0&&this.tick%(sprint?13:18)===0)this.event?.('step')
      if(this.y>477){this.respawn();return}
    }
    this.nearby=undefined
    for(const s of this.room.spots){
      if(s.kind==='flag'&&this.save.checkpoint===s.x)continue
      if(this.have.has(s.id)&&s.kind!=='flag')continue
      if(s.kind==='coin'||s.kind==='gem'){
        if(Math.abs(s.x-this.x)<19&&Math.abs(s.y-this.y+h.height*.53)<26&&this.claim(s.id)){
          if(s.kind==='coin')this.save.coins++
          else this.msg('Memory crystal added to the journal')
          this.effect(s.x,s.y,'#ffdc65','spark');this.event?.('coin')
        }
      }else if(Math.abs(s.x-this.x)<36&&Math.abs(s.y-this.y)<29&&(!this.nearby||Math.abs(s.x-this.x)<Math.abs(this.nearby.x-this.x)))this.nearby=s
    }
    if(pressed.has('interact')){
      if(this.lift&&this.ground===LIFT_GROUND){
        if(this.lift.ride(-dy)){this.msg('Lift departing');this.event?.('open')}
        else if(!this.lift.moving)this.msg('End of the lift line')
      }else this.interact()
    }
    if(this.lift){
      this.lift.step(dt)
      if(this.ground===LIFT_GROUND)this.y=this.lift.y
    }
    this.updateCombat(dt)
    this.look=approach(this.look,dx*42,125*dt)
    const desired=clamp(this.x-this.width*.39+this.look,0,Math.max(0,this.room.length-this.width))
    this.camera=this.save.settings.motion?desired:this.camera+(desired-this.camera)*.085
  }
  updateCombat(dt:number){
    for(const f of this.foes){
      if(!f.hp||Math.abs(f.x-this.x)>this.width+140)continue
      f.flash=Math.max(0,f.flash-dt)
      f.push=approach(f.push,0,310*dt);f.x=clamp(f.x+f.push*dt,f.home-f.range-8,f.home+f.range+8)
      if(f.stun>0){f.stun-=dt;continue}
      const d=this.x-f.x, close=Math.abs(d)<(f.kind==='sentry'?220:f.kind==='wolf'?135:80)&&Math.abs(f.y-this.y)<45
      if(f.phase>0){
        f.phase-=dt
        if(f.phase<.6&&f.phase+dt>=.6){
          if(f.kind==='sentry')this.shots.push({x:f.x+f.dir*16,y:f.y-22,vx:f.dir*205,vy:0,t:1.35,color:'#ff8e49',power:'enemy'})
          else f.push=f.dir*(f.kind==='wolf'?210:115)
        }
        if(f.kind!=='sentry'&&f.phase<.6&&f.phase>.34&&Math.abs(d)<23&&Math.abs(f.y-this.y)<22)this.damage(f.kind==='wolf'?18:13,f.dir)
      }else if(close){f.dir=d>0?1:-1;f.phase=.98}
      else if(f.kind!=='sentry'){
        f.x+=f.dir*(f.kind==='wolf'?43:33)*dt
        if(Math.abs(f.x-f.home)>f.range)f.dir=f.x>f.home?-1:1
      }
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i];s.t-=dt
      if(s.power==='bounce'||s.power==='meal')s.vy+=360*dt
      if(s.power==='spark'){
        const f=this.foes.find(f=>f.hp&&Math.abs(f.x-s.x)<150)
        if(f)s.vy=approach(s.vy,(f.y-22-s.y)*5,380*dt)
      }
      s.x+=s.vx*dt;s.y+=s.vy*dt
      if(s.power==='enemy'){
        if(Math.abs(s.x-this.x)<15&&Math.abs(s.y-(this.y-this.hero.height*.5))<this.hero.height*.48){this.damage(17,Math.sign(s.vx));s.t=0}
      }else{
        for(const f of this.foes)if(f.hp&&Math.abs(f.x-s.x)<19&&s.y>f.y-38&&s.y<f.y+8){
          const force=s.power==='bark'?230:s.power==='meal'?20:85
          this.hitFoe(f,s.power==='meal'||s.power==='note'?0:1,Math.sign(s.vx)*force,s.power==='light'||s.power==='seed'||s.power==='note'||s.power==='meal'?2.3:.46)
          s.t=0;break
        }
        for(const p of this.room.spots)if(Math.abs(p.x-s.x)<21&&Math.abs(p.y-18-s.y)<22){
          if(p.kind==='switch'&&(s.power==='spark'||s.power==='light'||s.power==='bark'))this.interact(p)
          if(p.kind==='rock'&&s.power==='paint')this.breakSpot(p)
        }
      }
      for(const tile of this.room.tiles)if(s.x>tile.x&&s.x<tile.x+tile.w&&s.y>tile.y&&s.y<tile.y+tile.h&&tile.kind!=='secret'&&!tile.dx&&!tile.dy){
        if(s.power==='bounce'&&s.vy>35){s.y=tile.y-2;s.vy=-155}else s.t=0
      }
      if(s.t<=0){this.shots[i]=this.shots[this.shots.length-1];this.shots.pop()}
    }
    for(let i=this.effects.length-1;i>=0;i--)if((this.effects[i].t-=dt)<=0)this.effects.splice(i,1)
  }
  frame(){
    if(this.climb>=0)return this.fire>0?36:32+Math.floor(this.climbPhase)
    if(this.hurt>.6)return 22
    if(this.attack>0)return (this.crouch?52:24)+Math.min(this.crouch?1:3,Math.floor((.26-this.attack)*16))
    if(this.fire>0)return (this.crouch?52:28)+Number(this.fire<.16)
    if(this.swim)return 40+Math.floor(this.time*11)%8
    if(this.ground<0)return this.vy< -55?16:this.vy<55?17:18
    if(this.land>0)return 19
    if(this.crouch)return Math.abs(this.vx)>15?20+Math.floor(this.distance/7)%2:20
    if(this.push)return 48+Math.floor(this.distance/7)%4
    if(Math.abs(this.vx)>10)return 8+Math.floor(this.distance/this.hero.stride)%8
    const idle=this.tick%230
    return idle>213?4+Math.floor((idle-214)/4):Math.floor(idle/8)%4===3&&idle%60>19&&idle%60<30?3:Math.floor(idle/24)%3
  }
}
