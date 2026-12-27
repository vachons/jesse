import { DYES, clamp } from './catalog.ts'
import { platforms, type Prop, type Tile } from './world.ts'
import type { Game } from './sim.ts'
import type { Kit } from './save.ts'
import pins from './pins.json'

export const HEIGHT=420
export const ICONS=['pack','map','coin','gem','sword','pick','shovel','torch','scroll','journal','apple','bread','heart','bolt','meal','crate'] as const
export type IconName=typeof ICONS[number]
type Sheet={valley:HTMLImageElement;meadow:HTMLImageElement;icons:HTMLImageElement;crew:HTMLImageElement}
const cells={oak:[0,0,282,402],sign:[300,0,45,64],chest:[366,0,56,45],lamp:[430,0,60,96],flag:[500,0,108,96],earth:[300,108,336,134],bush:[300,253,124,74],pine:[438,253,172,126],fungus:[0,420,75,58],deck:[80,420,138,78]} as const
type Art=keyof typeof cells
const hash=(x:number)=>{const z=Math.sin(x*127.1+13.7)*43758.5453;return z-Math.floor(z)}
const image=(path:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(`Could not load ${path}`));i.src=path})
export async function loadArt():Promise<Sheet>{
  const [valley,meadow,icons,crew]=await Promise.all(['valley','meadow','icons','crew'].map(id=>image(`/game/${id}.png`)))
  return {valley,meadow,icons,crew}
}
let ctx:CanvasRenderingContext2D
let art:Sheet|undefined
let oldArt:Sheet|undefined
const tinted=new Map<string,HTMLCanvasElement>()
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
const palette=['#102649','#134674','#137caa','#32c7d4','#8f152d','#d82724','#f64e23','#ff9231','#6ffbf4','#713532'].map(rgb)
const pack=(v:number[])=>v[0]*65536+v[1]*256+v[2]
const slots=new Map(palette.map((v,i)=>[pack(v),i]))
function shade(hex:string,n:number){return rgb(hex).map(c=>n<=1?Math.round(c*n):Math.round(c+(255-c)*(n-1)))}
function crewTint(assets:Sheet,hero:number,kit:Kit,power?:string){
  if(oldArt!==assets){oldArt=assets;tinted.clear()}
  const key=`${hero}/${kit.dye}/${kit.suit}/${kit.outfit}`
  const cached=tinted.get(key);if(cached)return cached
  const cv=document.createElement('canvas');cv.width=448;cv.height=392
  const c=cv.getContext('2d',{willReadFrequently:true})!
  c.drawImage(assets.crew,0,hero*392,448,392,0,0,448,392)
  const im=c.getImageData(0,0,448,392),d=im.data,dye=DYES[kit.dye]
  const color=kit.outfit===2?'#55546d':kit.outfit===1&&kit.dye===0?'#688e43':dye.coat
  const values=[...[.41,.69,1,1.27].map(n=>shade(color,n)),...[.49,.73,1,1.34].map(n=>shade(dye.scarf,n)),rgb(power||'#6ffbf4'),rgb(kit.outfit===1?'#627268':kit.outfit===2?'#37344f':'#713532')]
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue
    const index=slots.get(d[i]*65536+d[i+1]*256+d[i+2])
    if(index!==undefined){const [r,g,b]=values[index];d[i]=r;d[i+1]=g;d[i+2]=b}
  }
  c.putImageData(im,0,0)
  if(tinted.size>24)tinted.clear()
  tinted.set(key,cv);return cv
}
function rect(x:number,y:number,w:number,h:number,color:string){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function poly(color:string,points:number[]){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.round(points[0]),Math.round(points[1]))
  for(let i=2;i<points.length;i+=2)ctx.lineTo(Math.round(points[i]),Math.round(points[i+1]))
  ctx.fill()
}
function line(color:string,w:number,x:number,y:number,x2:number,y2:number){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(Math.round(x),Math.round(y));ctx.lineTo(Math.round(x2),Math.round(y2));ctx.stroke()
}
function sprite(name:Art,x:number,y:number,w:number,h?:number){
  const [sx,sy,sw,sh]=cells[name]
  if(art)ctx.drawImage(art.meadow,sx,sy,sw,sh,Math.round(x),Math.round(y),Math.round(w),Math.round(h??w*sh/sw))
  else rect(x,y+4,w,(h??w*sh/sw)-4,name==='earth'?'#3f5343':'#799958')
}
function base(name:Art,x:number,y:number,w:number){const [,,sw,sh]=cells[name];sprite(name,x,y-w*sh/sw,w)}
function icon(name:IconName,x:number,y:number,w:number){
  const i=ICONS.indexOf(name)
  if(art)ctx.drawImage(art.icons,i%4*64,Math.floor(i/4)*64,64,64,Math.round(x),Math.round(y),w,w)
  else rect(x+3,y+3,w-6,w-6,'#eac35c')
}
export function drawActor(c:CanvasRenderingContext2D,assets:Sheet|undefined,hero:number,kit:Kit,frame:number,x:number,y:number,dir:number,size=1,power?:string,tool=-1,anchors=false){
  const old=ctx,previous=art;ctx=c;art=assets
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir*size,size);c.imageSmoothingEnabled=false
  if(assets)c.drawImage(crewTint(assets,hero,kit,power),frame%8*56,Math.floor(frame/8)*56,56,56,-28,-54,56,56)
  else{rect(-10,-30,20,30,'#175a77');rect(-10,-44,20,18,'#c8864e')}
  const [head,hand,, , , accessory]=pins[hero][frame]
  const rear=frame>=32&&frame<=39
  if(kit.gear===1){
    const offsets=rear?[-9,-4]:hero===3?[1,-4]:[2,-2]
    rect(head[0]+offsets[0],head[1]+offsets[1],rear?18:9,3,'#574144')
    if(!rear){rect(head[0]+offsets[0]+2,head[1]+offsets[1],7,6,'#3c263c');rect(head[0]+offsets[0]+3,head[1]+offsets[1]+1,5,4,'#e5c165')}
  }
  if(kit.gear===2){rect(head[0]-8,head[1]-11,15,5,'#354761');rect(head[0]-9,head[1]-7,rear?18:22,3,'#192a44');rect(head[0]-7,head[1]-11,12,1,'#7187a0')}
  if(kit.gear===3){rect(head[0]-8,head[1]-6,17,2,'#34323d');if(!rear){rect(head[0]+7,head[1]-8,5,5,'#e2ad55');rect(head[0]+10,head[1]-7,3,3,'#fff6bd')}}
  if(kit.outfit===1){rect(accessory[0]-3,accessory[1]+6,5,6,'#986137');rect(accessory[0]-2,accessory[1]+6,3,1,'#e3aa60')}
  if(kit.outfit===2)rect(accessory[0]-3,accessory[1]+3,7,7,'#393846')
  if(tool>=0){
    const weapon=(['sword','pick','shovel','torch'] as const)[tool]
    if(frame>=24&&frame<=29||frame>=52&&frame<=53)icon(weapon,hand[0]-4,hand[1]-14,19)
    else if(hero!==3&&!rear)icon(weapon,accessory[0]-8,accessory[1]-2,11)
  }
  if(anchors)pins[hero][frame].forEach(([ax,ay],i)=>{rect(ax-1,ay-1,3,3,['#ff809e','#6ff','#5ef','#fd6','#fd4','#d9f'][i]);rect(-1,0,3,2,'#fff')})
  c.restore();ctx=old;art=previous
}
function tiles(t:Tile,x:number,y:number,clock:number){
  if(t.kind==='earth'){
    sprite('earth',x,y-8,t.w,t.h+8)
  }else if(t.kind==='deck'){
    sprite('deck',x-5,y-t.w*.14,t.w+10)
  }else if(t.kind==='secret'){
    rect(x,y,t.w,13,'#1c5357');rect(x+2,y,t.w-4,3,'#8bf8e0')
    for(let i=6;i<t.w-5;i+=15)rect(x+i,y+5,5,2,clock%1>.5?'#3fa99b':'#73cbb3')
  }else{
    rect(x,y,t.w,t.h,'#272739')
    for(let j=3;j<t.h;j+=13)for(let i=-(j%2)*11;i<t.w;i+=22){
      const h=hash(i+j*19+t.x),xx=Math.max(i,1),ww=Math.min(i+20,t.w-1)-xx
      if(ww<1)continue
      rect(x+xx,y+j,ww,11,['#535262','#60565f','#605b69','#494858'][Math.floor(h*4)])
      rect(x+xx,y+j,ww,1,h>.4?'#867d82':'#716873')
      rect(x+xx,y+j+10,ww,1,'#353448')
      if(h>.8)rect(x+xx+2,y+j+5,5,2,'#56675e')
    }
    rect(x-1,y-1,t.w+2,5,'#ae9c83');rect(x,y,t.w,1,'#eee1b3');rect(x,y+5,t.w,2,'#585366')
    for(let i=0;i<t.w;i+=22){rect(x+i,y+1,1,4,'#6a6170');if(hash(i+t.x)>.65)rect(x+i+1,y+5,8,3,'#557454')}
  }
}
function fixture(kind:Prop['kind'],x:number,y:number,w:number,lit=false){
  if(kind in cells){base(kind as Art,x,y,w);return}
  const tall=kind==='tower'
  if(kind==='arch'){
    const h=w*.96,top=y-h
    rect(x+5,top+20,w-10,h-20,'#474760')
    rect(x+8,top+22,w-16,h-22,'#807e85')
    for(let i=0;i<7;i++){
      const col=i%2?'#6e6875':'#a6a09b'
      rect(x+9,top+27+i*(h-28)/7,w-18,3,col)
      rect(x+9,top+30+i*(h-28)/7,w-18,1,'#565469')
    }
    const xx=x+w*.5
    poly('#b5ac9c',[xx-w*.29,y,xx-w*.29,top+52,xx-w*.19,top+38,xx,top+30,xx+w*.21,top+40,xx+w*.29,top+52,xx+w*.29,y])
    poly(lit?'#166a76':'#1d2336',[xx-w*.21,y,xx-w*.21,top+53,xx-w*.14,top+42,xx,top+36,xx+w*.14,top+43,xx+w*.21,top+55,xx+w*.21,y])
    if(lit)rect(xx-w*.19,y-3,w*.38,3,'#8beedd')
    for(const a of [x+w*.04,x+w*.76]){
      rect(a,top+16,w*.20,h-16,'#777689');rect(a+2,top+18,4,h-19,'#b5ada4')
      rect(a+w*.08,top+36,5,16,'#272839');rect(a+w*.08,top+39,2,10,'#e3ae5f')
      poly('#213950',[a-4,top+20,a+w*.11,top-12,a+w*.23,top+20])
      poly('#45939f',[a-4,top+20,a+w*.11,top-12,a+w*.07,top+20])
      rect(a+w*.10,top-19,2,8,'#e1b853')
    }
    return
  }
  const h=w*(tall?1.05:.76),t=y-h
  rect(x+13,t+24,w-26,h-24,'#4f4657')
  rect(x+17,t+26,w-34,h-26,tall?'#84808c':'#937157')
  for(let j=t+40;j<y-2;j+=11){
    rect(x+17,j,w-34,1,tall?'#64677b':'#725a50')
    for(let i=x+23+(j%2)*7;i<x+w-22;i+=22)rect(i,j-8,1,8,tall?'#706e81':'#7e6254')
  }
  rect(x+17,t+22,5,h-22,'#423645');rect(x+w-24,t+25,6,h-25,'#443b4d')
  rect(x+w*.29,t-28,17,57,'#473446');rect(x+w*.29+1,t-25,10,44,'#a95243');rect(x+w*.29-2,t-30,21,5,'#6a4251')
  const roofing=tall?['#243e61','#35809e','#4c9db1']:['#1c4352','#23686d','#3d9291']
  poly('#20283c',[x+2,t+28,x+w*.5,t-17,x+w-2,t+28])
  poly(roofing[0],[x+7,t+24,x+w*.5,t-13,x+w-7,t+24])
  poly(roofing[1],[x+7,t+24,x+w*.5,t-13,x+w*.52,t+24])
  for(let j=0;j<8;j++){
    const inset=(7-j)*(w/18)
    rect(x+inset+9,t-10+j*5,Math.max(4,w-2*inset-18),1,roofing[2])
  }
  rect(x+7,t+24,w-14,5,'#35293c');rect(x+9,t+24,w-18,1,'#7b7275')
  const mid=x+w*.5
  for(const a of [x+w*.28,x+w*.67]){
    rect(a-3,t+44,15,24,'#554454');rect(a,t+47,9,17,'#ffc777');rect(a+4,t+47,1,17,'#775457');rect(a,t+55,9,1,'#775457')
    rect(a-4,t+64,17,4,'#be946f')
  }
  rect(mid-16,y-41,32,41,'#4d424d');rect(mid-12,y-36,24,36,lit?'#325a62':'#252435')
  rect(mid-17,y-42,34,4,'#d4a97b');rect(mid-10,y-4,20,3,'#806452')
  if(tall){
    ctx.beginPath();ctx.arc(mid,t+23,12,0,Math.PI*2);ctx.fillStyle='#ffd78a';ctx.fill()
    ctx.beginPath();ctx.arc(mid,t+23,9,0,Math.PI*2);ctx.fillStyle='#313b55';ctx.fill()
    line('#ffde9d',1.5,mid,t+23,mid,t+17);line('#ffde9d',1.5,mid,t+23,mid+5,t+25)
  }
}
function interior(w:number,cam:number){
  rect(0,0,w,HEIGHT,'#1c2534')
  for(let i=0;i<10;i++){
    const x=i*109-cam*.7
    rect(x,0,104,337,i%2?'#343343':'#383645')
    for(let j=0;j<18;j++)line('#423c47',1,x,j*20,x+102,j*20)
    rect(x,0,9,337,'#1f2433');rect(x+8,0,2,337,'#775055')
  }
  const x=248-cam*.74
  poly('#877477',[x-5,254,x-5,153,x+37,112,x+81,87,x+133,114,x+172,154,x+172,254])
  poly('#6c99b1',[x,248,x,155,x+42,116,x+82,95,x+126,118,x+166,155,x+166,248])
  if(art){
    ctx.save();ctx.beginPath();ctx.moveTo(x,248);[[x,155],[x+42,116],[x+82,95],[x+126,118],[x+166,155],[x+166,248]].forEach(p=>ctx.lineTo(p[0],p[1]));ctx.clip()
    ctx.drawImage(art.valley,x-48,105,274,155);ctx.restore()
  }
  rect(x+80,97,5,151,'#5e5268');rect(x,180,167,5,'#564c61');rect(x-9,246,185,9,'#a28483')
  for(let k=0;k<5;k++){
    const xx=[47,117,460,525,654][k]-cam*.83, y=247-(k%3)*15
    rect(xx,y,58,90,'#302833');rect(xx+5,y+4,47,83,'#68504d')
    for(let j=0;j<4;j++){
      for(let i=0;i<7;i++){
        const r=hash(i+k*14+j),yl=10+r*7
        rect(xx+6+i*6,y+20*j+20-yl,4,yl,['#b87e53','#858d72','#855665','#69768a','#bd9d62'][Math.floor(r*5)])
      }
      rect(xx+3,y+20*j+21,53,4,'#3d2d38')
    }
  }
  rect(0,76,w,7,'#231d30');rect(0,82,w,2,'#7b5151')
}
function foe(kind:Game['foes'][number]['kind'],x:number,y:number,dir:number,time:number,phase:number,flash:number,stun:number){
  const up=phase>.61, glow=flash>0?'#fff6cf':up?'#ff7640':'#ffbd53'
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir,1)
  if(kind==='spider'){
    for(let i=0;i<4;i++){
      const offset=Math.floor(Math.sin(time*17+i*2)*3), dx=i*9-15
      line('#281d38',4,0,-12,dx,-10);line('#281d38',4,dx,-10,dx+offset,-2);line('#754962',1,dx,-10,dx+offset,-3)
    }
    poly('#211b34',[-16,-8,-18,-17,-13,-25,0,-26,7,-22,8,-11,17,-13,19,-6,13,-3,-3,-6])
    poly(flash?'#fad9b5':'#754268',[-15,-13,-15,-19,-10,-23,1,-23,5,-20,5,-13,-3,-10])
    rect(-12,-21,10,2,'#a95f7c');rect(11,-11,4,3,glow);rect(16,-9,2,2,glow)
  }else if(kind==='wolf'){
    for(const i of [-12,-5,5,12]){const x=i+Math.sin(time*13+i)*2;line('#262233',4,i,-13,x,-2);line('#8a7784',2,i,-13,x,-3)}
    poly('#252034',[-25,-22,-23,-25,-11,-21,-3,-25,8,-23,12,-30,16,-25,20,-26,23,-18,29,-16,26,-12,14,-11,8,-14,-13,-12,-17,-16])
    poly(flash?'#ffe3c1':'#756678',[-24,-22,-13,-19,-7,-22,7,-21,12,-27,14,-23,20,-24,22,-16,27,-16,25,-13,13,-14,5,-17,-13,-14,-18,-16])
    line('#b3a095',2,-11,-19,-2,-21);line('#b3a095',2,-2,-21,9,-20);line('#b3a095',2,9,-20,14,-23)
    rect(19,-21,3,2,glow);rect(25,-17,3,2,'#201d2c')
  }else{
    const bob=Math.round(Math.sin(time*5)*3), k=-12+bob
    rect(-13,k-17,26,25,'#2b2340');rect(-11,k-20,22,24,'#524c68');rect(-10,k-19,20,3,'#92879b')
    rect(-14,k-12,28,10,'#6e5c68');rect(-5,k-14,15,9,'#312638');rect(1,k-12,7,4,glow)
    rect(-9,k+5,4,4,'#ffd15e');rect(5,k+5,4,4,'#ffd15e');rect(-14,k-22,9,2,'#91a0aa');rect(5,k-22,9,2,'#91a0aa')
  }
  if(stun>0){rect(-7,-35,3,3,'#aefff3');rect(4,-39,2,2,'#ffffc7')}
  ctx.restore()
}
function sky(w:number,cam:number,level:number,clock:number,low:boolean){
  const grad=ctx.createLinearGradient(0,0,0,HEIGHT);grad.addColorStop(0,'#119cec');grad.addColorStop(.54,'#a5e3ea');grad.addColorStop(1,'#bce7ed')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,HEIGHT)
  if(art){
    const width=Math.max(w+80,HEIGHT*16/9+100)+105, height=width*9/16
    ctx.drawImage(art.valley,Math.round(-(width-w)*.25-Math.min(cam*.1,75)),0,Math.round(width),Math.round(height))
  }else{
    for(let i=0;i<12;i++){const x=i*97-cam*.13;poly(i%2?'#7abfd0':'#96d7db',[x-52,340,x+34,100+hash(i)*111,x+144,340])}
  }
  if(level!==0){rect(0,0,w,420,['transparent','#a05c751f','#62618f48','#21596849'][level]??'transparent')}
  if(low)return
  ctx.globalAlpha=.44
  for(let k=0;k<22;k++){
    const x=(hash(k)*w+clock*(1+k%3)*3)%(w+35),y=114+hash(k+51)*286
    rect(x,y,k%4===0?2:1,1,k%4===0?'#fffbe2':'#d6ffea')
  }
  ctx.globalAlpha=1
}
function transitSky(w:number,cam:number,time:number,reduced:boolean,lit:boolean){
  const dusk=ctx.createLinearGradient(0,0,0,420)
  dusk.addColorStop(0,'#211f48');dusk.addColorStop(.47,'#6b4672');dusk.addColorStop(.78,'#eba282');dusk.addColorStop(1,'#ffd6a1')
  ctx.fillStyle=dusk;ctx.fillRect(0,0,w,420)
  const sun=Math.round(w*.69-cam*.065)
  poly('#ffdba6',[sun-31,209,sun-22,190,sun-12,183,sun+13,183,sun+27,192,sun+34,208,sun+34,232,sun-31,232])
  for(let i=0;i<38;i++){
    const x=hash(i+260)*(w+140)-cam*.06,y=24+hash(i+320)*141
    rect(x,y,i%6?1:2,1,i%4?'#caaed0':'#ffe2b0')
  }
  for(let layer=0;layer<3;layer++){
    const spacing=[149,108,132][layer],depth=[.12,.28,.49][layer],offset=cam*depth
    const colors=['#987482','#675775','#403c60']
    const ground=[335,391,430][layer]
    for(let col=Math.floor(offset/spacing)-1;col*spacing<offset+w+spacing;col++){
      const seed=col*13+layer*67+240, x=col*spacing-offset, y=227+layer*18-hash(seed)*97
      const width=44+hash(seed+2)*(spacing-38)
      rect(x-21,ground-50,spacing+21,55,colors[layer]);rect(x,y,width,ground-y,colors[layer])
      const cap=width*.24
      poly(colors[layer],[x-4,y+1,x+cap,y-16,x+width-cap,y-16,x+width+5,y+1])
      if(col%3!==0){
        rect(x+Math.round(width*.52),y-41,3,26,colors[layer])
        rect(x+Math.round(width*.52)-3,y-42,9,2,colors[layer])
      }
      for(let r=0;r<5;r++)for(let k=0;k<4;k++){
        if(hash(seed+r*7+k)<.5)continue
        rect(x+7+k*(width-12)/4,y+13+r*17,layer===2?4:3,layer===2?8:4,layer===2?(lit?'#bcebd5':'#bf8297'):'#cb91a3')
      }
    }
  }
  const railY=307
  rect(0,railY,w,8,'#302e4c');rect(0,railY,w,2,'#c4878b')
  for(let i=0;i<(w+140)/134;i++){
    const x=i*134-cam*.6%134
    rect(x,railY,8,118,'#302e4c');line('#302e4c',4,x,railY+24,x+37,railY)
  }
  if(lit&&!reduced){
    const x=(time*70)%(w+140)-130
    poly('#d48367',[x,railY-5,x+9,railY-18,x+86,railY-18,x+105,railY-5])
    rect(x+16,railY-15,69,5,'#ffdda0');rect(x+96,railY-9,7,3,'#fff1c7')
  }
}

export function drawWorld(c:CanvasRenderingContext2D,assets:Sheet|undefined,g:Game,w:number,alpha:number){
  ctx=c;art=assets
  c.imageSmoothingEnabled=false
  const room=g.room,dt=g.time, low=g.save.settings.motion
  const cam=Math.round(g.camera),left=cam-300,right=cam+w+300
  if(room.interior)interior(w,cam)
  else if(room.lift)transitSky(w,cam,dt,low,g.have.has('transit-dispatch'))
  else sky(w,cam,g.save.room,dt,low)
  if(g.save.room===3){
    rect(0,379,w,41,'#2b9da9');rect(0,379,w,2,'#9aebd2')
    for(let i=0;i<65;i++){
      const x=(i*39+dt*17*Math.sign(i%3-1))%(w+60)
      rect(x,381+hash(i+25)*37,8+hash(i)*21,1,i%2?'#a6e5d0':'#3fbbb9')
    }
  }
  for(const o of room.props)if(o.x+o.w>left&&o.x<right&&o.kind!=='oak'){
    let lit=false
    if(o.kind==='arch')lit=g.canExit
    fixture(o.kind,o.x-cam,o.y,o.w,lit)
  }
  for(const t of room.tiles){
    if(t.kind==='secret'&&!g.reveal&&!g.torch)continue
    const p=platforms(t,dt)
    if(p.x+t.w>left&&p.x<right)tiles(t,p.x-cam,p.y,dt)
  }
  if(g.lift){
    const {x:wx,width,floors}=g.lift.plan,x=wx-cam,y=g.lift.y
    if(x+width>left-cam&&x<right-cam){
      for(const px of [x+4,x+width-8]){
        rect(px,108,5,260,'#302b43');rect(px+2,108,2,260,'#a18887')
        for(let rung=120;rung<366;rung+=14)rect(px-2,rung,9,2,'#766471')
      }
      rect(x,107,width,8,'#392f45');rect(x+3,108,width-6,2,'#b88e85')
      for(const floor of floors){
        rect(x-4,floor,13,5,'#b98969');rect(x+width-9,floor,13,5,'#b98969')
      }
      rect(x,y-11,width,17,'#282538');rect(x+2,y-9,width-4,11,'#887284');rect(x,y-2,width,4,'#e7b981')
      rect(x+3,y-37,3,27,'#d1a77d');rect(x+width-6,y-37,3,27,'#d1a77d')
      rect(x+4,y-37,width-8,2,'#deb386');rect(x+4,y-22,width-8,2,'#c68e74')
      for(let post=14;post<width-10;post+=13)rect(x+post,y-34,2,20,'#ab8583')
      rect(x+width/2-13,y-49,26,14,'#29243a')
      c.font='bold 10px monospace';c.textAlign='center';c.fillStyle='#ffe0a8'
      c.fillText(g.lift.moving?(g.lift.destination>g.lift.floor?'↑':'↓'):`0${g.lift.floor+1}`,x+width/2,y-39)
    }
  }
  if(g.plant>0)tiles({x:0,y:0,w:70,h:9,kind:'secret'},g.plantX-cam,g.plantY,dt)
  for(const [wx,t,b] of room.ladder){
    const x=wx-cam
    if(x<-30||x>w+30)continue
    for(const a of [x-13,x+12]){
      rect(a-1,t-10,4,b-t+10,'#2d2836');rect(a,t-10,2,b-t+10,'#b18355')
    }
    for(let j=t-6;j<b;j+=16){rect(x-13,j,28,4,'#694434');rect(x-12,j,26,2,'#e1ab6c')}
  }
  for(const o of room.props)if(o.kind==='oak'&&o.x+o.w>left&&o.x<right)base('oak',o.x-cam*1.18,o.y+2,o.w)
  if(room.crate!==undefined){
    const x=g.crate-cam,pp=room.plate!-cam,gx=room.gate!-cam
    icon('crate',x-15,g.crateY-30,30)
    rect(pp-23,332,46,g.plate?3:5,'#463b40');rect(pp-21,g.plate?333:331,42,2,g.plate?'#b9eb6a':'#b69a57')
    const y=239-100*g.gate
    rect(gx-14,237,3,100,'#4d414c');rect(gx+11,237,3,100,'#79636b')
    ctx.save();ctx.beginPath();ctx.rect(gx-15,238,30,98);ctx.clip()
    rect(gx-10,y,20,98,'#514957');rect(gx-9,y,17,96,'#89838a')
    for(let i=2;i<95;i+=12){rect(gx-9,y+i,17,2,'#504759');rect(gx-8,y+i-1,16,1,'#c1ada4')}
    ctx.restore();rect(gx-17,233,34,6,'#40374b');rect(gx-17,233,34,2,'#bb9768')
  }
  for(const s of room.spots){
    const x=s.x-cam,y=s.y,found=g.have.has(s.id)
    if(x< -50||x>w+50)continue
    if(s.kind==='coin'||s.kind==='gem'){
      if(found)continue
      const bob=low?0:Math.round(Math.sin(dt*3+s.x*.05)*2), sz=s.kind==='coin'?14:21
      icon(s.kind,x-sz*.5,y-sz*.5+bob,sz)
      if(!low&&Math.sin(dt*3+s.x)>.7)rect(x+9,y-10+bob,2,2,'#fff9e0')
    }else if(s.kind==='apple'||s.kind==='bread'){
      if(!found)icon(s.kind,x-10,y-19,20)
    }else if(s.kind==='flag'){
      if(!room.props.some(o=>o.kind==='flag'&&Math.abs(o.x-s.x)<9))base('flag',x,y,45)
      if(found)rect(x+1,y-38,3,3,'#c3ff7d')
    }else if(s.kind==='chest'){
      if(found){
        rect(x-19,y-27,37,21,'#5e302e');rect(x-17,y-26,32,9,'#eeb44e');rect(x-14,y-24,26,6,'#211e35')
        rect(x-20,y-15,40,15,'#623332');rect(x-19,y-16,38,3,'#ffcc63')
        rect(x-17,y-12,5,11,'#b97a3f');rect(x+12,y-12,5,11,'#d19246');rect(x-2,y-13,5,5,'#ffd66d')
      }else base('chest',x-23,y,46)
    }else if(s.id==='harbor-transit'){
      fixture('arch',x-28,y,56,g.canExit)
    }else if(s.kind==='lift-call'||s.kind==='signal'||s.kind==='dispatch'){
      const tower=s.kind==='dispatch'?57:s.kind==='signal'?37:24
      rect(x-10,y-tower,20,tower,'#29263c');rect(x-7,y-tower+4,14,tower-4,'#7e6979')
      rect(x-12,y-4,24,4,'#b58e7b')
      rect(x-6,y-tower+6,12,11,'#30283e')
      const active=s.kind==='lift-call'?g.lift?.floor===s.order&&!g.lift?.moving:found
      rect(x-3,y-tower+8,6,6,active?'#b2f5db':'#ffc28c')
      if(s.kind==='dispatch'){rect(x-2,y-tower-14,4,13,'#ab8793');rect(x-5,y-tower-16,10,3,active?'#c2fae2':'#f1a28e')}
    }else if(s.kind==='bell'||s.kind==='beacon'||s.kind==='relays'||s.kind==='switch'){
      const size=s.kind==='beacon'?61:s.kind==='switch'?27:43
      rect(x-12,y-size,24,size,'#3e354b');rect(x-10,y-size+2,20,size-3,'#876950')
      rect(x-8,y-size+4,16,size-8,'#4e465b');rect(x-17,y-5,34,5,'#a8896f')
      poly(found?'#99f5bf':'#ffd57c',[x,y-size-7,x+8,y-size+3,x,y-size+13,x-8,y-size+3])
      rect(x-2,y-size+1,4,4,found?'#e1ffe5':'#fff3a9')
      if(s.order!==undefined){c.font='bold 11px monospace';c.textAlign='center';c.fillStyle='#fff2c7';c.fillText(['I','II','III'][s.order],x,y-11)}
    }else if(!found&&s.kind==='rock'){
      poly('#3a354c',[x-16,y,x-15,y-14,x-8,y-24,x+7,y-22,x+15,y-10,x+19,y]);line('#ba9f94',2,x-8,y-22,x-13,y-13);line('#c0a392',1,x,y-20,x+8,y-7)
    }else if(!found&&s.kind==='soil')rect(x-15,y-2,30,4,'#896351')
    else if(s.kind==='door'&&room.interior)fixture('arch',x-39,y,78,true)
  }
  for(const f of g.foes)if(f.hp>0&&f.x>left&&f.x<right)foe(f.kind,f.x-cam,f.y,f.dir,dt,f.phase,f.flash,f.stun)
  for(const s of g.shots){
    const x=s.x-cam
    rect(x-2,s.y-2,5,5,s.color);rect(x-1,s.y-1,3,3,'#ffffff');c.globalAlpha=.47;rect(x-s.vx*.033,s.y-s.vy*.033,4,3,s.color);c.globalAlpha=1
  }
  const x=g.px+(g.x-g.px)*alpha-cam,y=g.py+(g.y-g.py)*alpha
  if(g.torch&&g.save.tool===3){
    c.save();c.translate(x,y-24);c.rotate(g.aim);const grad=c.createLinearGradient(0,0,155,0);grad.addColorStop(0,'#fff5b499');grad.addColorStop(1,'#fff5b400')
    c.fillStyle=grad;c.beginPath();c.moveTo(12,0);c.lineTo(155,-37);c.lineTo(155,37);c.closePath();c.fill();c.restore()
  }
  if(g.ground>=0){c.fillStyle='#14152963';c.beginPath();c.ellipse(x,y,16,3,0,0,6.284);c.fill()}
  if(!(g.hurt>.05&&!low&&g.tick%8<2))drawActor(c,assets,g.save.hero,g.kit,g.frame(),x,y,g.climb>=0?1:g.facing,1,g.power.color,g.save.tool)
  for(const fx of g.effects){
    const a=1-fx.t/fx.max,x=fx.x-cam,y=fx.y
    c.globalAlpha=1-a
    if(fx.kind==='spark'){
      for(let i=0;i<(low?4:9);i++)rect(x+Math.sin(i*2.4)*a*26,y+Math.cos(i*2.4)*a*16,2,2,fx.color)
    }else{
      c.strokeStyle=fx.color;c.lineWidth=fx.kind==='slash'?3:2;c.beginPath()
      if(fx.kind==='slash')c.arc(x-g.facing*11,y,22,g.facing===1?-.93:2.26,g.facing===1?1:4.14)
      else c.arc(x,y,7+a*35,0,6.284)
      c.stroke()
    }
    c.globalAlpha=1
  }
  if(g.transition>0)rect(0,0,w,HEIGHT,`rgba(13,17,27,${clamp(1-Math.abs(g.transition-.19)/.19,0,1)})`)
}
