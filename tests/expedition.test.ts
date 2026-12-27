import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HEROES, POWERS, type Action } from '../src/game/catalog.ts'
import { Game } from '../src/game/sim.ts'
import { newSave, loadSave, writeSave, validateSave, SAVE_KEY } from '../src/game/save.ts'
import { ROOMS, SIGNALS, TRANSIT, WORKSHOP, platforms } from '../src/game/world.ts'
import { LIFT_GROUND } from '../src/game/lift.ts'

function step(g:Game,count:number,held:Action[]=[],pressed:Action[]=[]){
  const input={held:new Set(held),pressed:new Set(pressed)}
  for(let i=0;i<count;i++){g.step(input);input.pressed.clear()}
}
const storage=()=>{
  const values=new Map<string,string>()
  return {getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v)}
}

for(const [i,hero] of HEROES.entries()){
  test(`${hero.name}: responsive acceleration, jump, and all eight ladder frames`,()=>{
    const g=new Game();g.save.hero=i
    step(g,18,['right']);assert.ok(g.x>235+18)
    step(g,6,['jump'],['jump']);assert.equal(g.frame(),16)
    const jumpY=g.y
    step(g,15,['jump']);assert.ok(g.y<jumpY-16)
    step(g,60);assert.equal(g.y,329)
    g.x=800;g.y=321;g.vx=0;g.vy=0;g.ground=2
    const frames=new Set<number>()
    for(let j=0;j<42;j++){step(g,1,['up']);frames.add(g.frame())}
    const ascend=g.y;assert.ok(ascend<321-35)
    assert.equal([...frames].filter(f=>f>=32&&f<=39).length,8)
    const frame=g.frame();step(g,4);assert.equal(g.frame(),frame);assert.equal(g.y,ascend)
    step(g,6,['down']);assert.ok(g.y>ascend)
    step(g,3,['right','jump'],['jump']);assert.equal(g.climb,-1);assert.ok(g.vy<0)
  })
  for(const [j,power] of POWERS[i].entries()){
    test(`${hero.name}: ${power.name} activation consumes energy and is cooldown gated`,()=>{
      const g=new Game();g.save.hero=i;g.kit.suit=j
      step(g,1,[],['power']);assert.equal(g.energy,83);assert.equal(g.frame(),29-1)
      assert.ok(g.effects.length)
      step(g,1,[],['power']);assert.ok(g.energy<84&&g.energy>83)
    })
  }
}
test('Prologue: skip the gap via the observation deck, then reach a checkpoint',()=>{
  const g=new Game()
  for(let i=0;i<200&&g.x<421;i++)step(g,1,['right','sprint'])
  assert.ok(g.x>=421&&g.x<427)
  step(g,32,['right','sprint','jump'],['jump'])
  step(g,9,['right'])
  assert.ok(g.x>526&&g.x<573)
  assert.equal(g.ground,1)
  step(g,33,['right','sprint','jump'],['jump'])
  for(let i=0;i<40&&g.x<663;i++)step(g,1,['right'])
  step(g,21)
  assert.ok(g.x>=637&&g.x<705)
  assert.equal(g.y,321)
  step(g,1,[],['interact']);assert.equal(g.save.checkpoint,670)
  assert.equal(g.travel(1),false)
  g.y=500;step(g,1);assert.equal(g.x,670);assert.equal(g.hp,100)
})
test('Pressure plate responds to crate, gate blocks passage without weight',()=>{
  const g=new Game()
  g.x=1058;g.y=336;g.ground=4
  step(g,110,['right','sprint'])
  assert.ok(g.crate>1176&&g.crate<1210);assert.ok(g.plate);assert.ok(g.gate>.35)
  g.crate=1086;g.x=1224;g.y=336;g.vx=0;step(g,24)
  step(g,45,['right']);assert.ok(g.x<=1240);assert.equal(g.gate,0)
  g.interact(g.room.spots.find(s=>s.id==='pass-switch'))
  step(g,55,['right']);assert.ok(g.x>1254)
})
test('Coyote time works after leaving the starting cliff; early release shortens jump',()=>{
  const a=new Game(),b=new Game()
  a.x=441;step(a,12,['right','sprint']);assert.equal(a.ground,-1);assert.ok(a.coyote>0)
  step(a,1,['right','jump'],['jump']);assert.ok(a.vy<0)
  const c=new Game();step(b,1,['jump'],['jump']);step(c,1,['jump'],['jump'])
  step(b,26,['jump']);step(c,26)
  assert.ok(b.y<c.y-13)
})
test('Landing consumes a buffered jump and moving decks carry passengers',()=>{
  const g=new Game()
  g.y=315;g.vy=190;g.ground=-1;step(g,1,['jump'],['jump']);step(g,9,['jump']);assert.ok(g.vy<0)
  g.arrive(1)
  const tile=g.room.tiles[1],pos=platforms(tile,g.time)
  g.x=pos.x+30;g.y=pos.y;g.ground=1;g.vy=0
  const x=g.x;step(g,20);assert.ok(g.x>x+1);assert.equal(g.ground,1)
})
test('Interior return, chest idempotency, food use, and campaign dependency order',()=>{
  const g=new Game()
  g.interact(g.room.spots.find(s=>s.id==='workshop'));step(g,24)
  assert.equal(g.save.room,4)
  const chest=g.room.spots.find(s=>s.id==='keeper-chest')
  g.interact(chest);g.interact(chest)
  assert.equal(g.save.coins,12);assert.equal(g.save.food[1],1)
  g.hp=50;assert.ok(g.eat(1));assert.equal(g.hp,75);assert.equal(g.eat(1),false)
  g.interact(g.room.spots.find(s=>s.id==='out'));step(g,24)
  assert.equal(g.x,1076);assert.equal(g.y,336)
  const exit=g.room.spots.find(s=>s.kind==='exit')
  g.interact(exit);assert.equal(g.target,-1)
  g.interact(g.room.spots.find(s=>s.id==='pass-switch'));g.interact(exit);step(g,24)
  assert.equal(g.save.room,1)
  g.interact(g.room.spots.find(s=>s.kind==='exit'));assert.equal(g.target,-1)
  for(const b of g.room.spots.filter(s=>s.kind==='bell'))g.interact(b)
  g.interact(g.room.spots.find(s=>s.kind==='exit'));step(g,24)
  assert.equal(g.save.room,2)
  const relays=g.room.spots.filter(s=>s.kind==='relays')
  g.interact(relays[2]);assert.equal(g.progress,0)
  for(const r of relays)g.interact(r)
  assert.equal(g.progress,3);assert.equal(g.canExit,false)
  for(const f of g.foes.filter(f=>f.kind==='sentry'))g.hitFoe(f,4,0)
  const reload=new Game(validateSave(g.save)!)
  assert.ok(reload.canExit)
  reload.interact(reload.room.spots.find(s=>s.kind==='exit'));step(reload,24)
  assert.equal(reload.save.room,3)
  reload.interact(reload.room.spots.find(s=>s.kind==='beacon'));assert.ok(reload.save.finished)
  assert.ok(validateSave(reload.save)?.finished)
})
test('World data connections are locally valid and item identifiers unique',()=>{
  const seen=new Set<string>()
  for(const r of ROOMS){
    assert.ok(r.tiles.some(t=>r.spawn[0]>=t.x&&r.spawn[0]<=t.x+t.w&&r.spawn[1]===t.y))
    for(const s of r.spots){
      assert.ok(s.x>=0&&s.x<r.length);assert.ok(!seen.has(s.id));seen.add(s.id)
      if(s.target!==undefined)assert.ok(ROOMS[s.target])
    }
    for(const [x,t,b] of r.ladder){
      assert.ok(t<b)
      assert.ok(r.tiles.some(s=>x>=s.x&&x<=s.x+s.w&&t===s.y))
      assert.ok(r.tiles.some(s=>x>=s.x&&x<=s.x+s.w&&b===s.y))
    }
  }
})
test('Existing harbor save unlocks Transit without losing progress or changing the workshop ID',()=>{
  const old={...newSave(),hero:3,unlocked:3,room:3,checkpoint:835,coins:81,collected:['harbor-flag','beacon','keeper-mem']}
  const decoded=validateSave(old)!
  assert.equal(decoded.hero,3);assert.equal(decoded.checkpoint,835);assert.equal(decoded.coins,81)
  assert.equal(decoded.room,3);assert.ok(decoded.finished);assert.equal(decoded.unlocked,4)
  assert.ok(decoded.collected.includes('keeper-mem'))
  const g=new Game(decoded)
  assert.equal(g.travel(WORKSHOP),false)
  assert.equal(g.travel(TRANSIT),true)
  assert.equal(validateSave(g.save)?.room,TRANSIT)
  assert.equal(validateSave({...old,room:WORKSHOP})?.room,WORKSHOP)
  assert.equal(new Game().travel(TRANSIT),false)
})
test('Board at Yard, ride through Bridge and Spire, reverse and disembark',()=>{
  const g=new Game();g.arrive(TRANSIT)
  g.x=490
  step(g,41,['right'])
  assert.equal(g.ground,LIFT_GROUND)
  step(g,1,[],['interact'])
  assert.ok(g.lift?.moving);assert.ok(g.y<355&&g.y>349)
  step(g,60);assert.equal(g.y,250);assert.equal(g.ground,LIFT_GROUND)
  step(g,1,[],['interact']);step(g,60)
  assert.equal(g.y,145);assert.equal(g.lift?.floor,2)
  step(g,1,['down'],['interact']);step(g,60)
  assert.equal(g.y,250)
  step(g,55,['right'])
  assert.ok(g.x>650);assert.equal(g.y,250);assert.notEqual(g.ground,LIFT_GROUND)
})
test('Bridge call moves an empty lift; checkpoint resumes on upper floor and can call again',()=>{
  const g=new Game();g.arrive(TRANSIT)
  g.x=651;g.y=250;g.ground=2
  step(g,1,[],['interact']);assert.equal(g.lift?.destination,1)
  step(g,61);assert.equal(g.lift?.floor,1);assert.equal(g.y,250)
  g.x=754;step(g,1,[],['interact']);assert.equal(g.save.checkpoint,754)
  g.respawn();assert.equal(g.y,250);assert.equal(g.lift?.floor,0)
  g.x=652;step(g,1,[],['interact']);step(g,61)
  assert.equal(g.lift?.floor,1)
})
test('Signals can be aligned out of order; dispatch is gated and survives reload',()=>{
  const save=validateSave({...newSave(),room:TRANSIT,unlocked:4,collected:['beacon']})!
  const g=new Game(save), dispatch=g.room.spots.find(s=>s.kind==='dispatch')
  g.interact(dispatch);assert.equal(g.progress,0)
  for(const id of [...SIGNALS].reverse())g.interact(g.room.spots.find(s=>s.id===id))
  assert.equal(g.progress,3)
  g.interact(dispatch);g.interact(dispatch)
  assert.equal(g.progress,4)
  assert.equal(new Game(validateSave(g.save)!).progress,4)
  assert.equal(validateSave({...save,collected:['beacon','transit-dispatch']})?.collected.includes('transit-dispatch'),false)
})
test('Save normalization, local recovery, and unknown-version preservation',()=>{
  const s=storage(),a=newSave()
  a.coins=9;a.hero=3;a.kit[3].gear=1
  assert.equal(writeSave(s,a),'Saved on this device')
  a.coins=12;writeSave(s,a)
  assert.equal(loadSave(s).save.coins,12)
  s.setItem(SAVE_KEY,'{malformed')
  const recovered=loadSave(s)
  assert.equal(recovered.save.coins,9);assert.equal(recovered.save.kit[3].gear,1)
  assert.equal(recovered.status,'Recovered previous save')
  const unknown=JSON.stringify({...a,version:2});s.setItem(SAVE_KEY,unknown)
  assert.ok(writeSave(s,newSave()).startsWith('Unknown save kept'))
  assert.equal(s.getItem(SAVE_KEY),unknown)
  assert.equal(validateSave({version:0}),null)
  const normalized=validateSave({...a,hero:500,kit:[{dye:-9}],room:3})
  assert.equal(normalized?.hero,3);assert.equal(normalized?.kit[0].dye,0);assert.equal(normalized?.room,0)
})
