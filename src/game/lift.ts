import { approach } from './catalog.ts'
import type { LiftPlan } from './world.ts'

export const LIFT_GROUND=98

export class Lift {
  y:number
  floor=0
  destination=0
  direction=1

  readonly plan:LiftPlan
  constructor(plan:LiftPlan){this.plan=plan;this.y=plan.floors[0]}
  get moving(){return this.y!==this.plan.floors[this.destination]}
  contains(actorX:number){
    const {x,width}=this.plan
    return actorX>x-8&&actorX<x+width+8
  }
  call(floor:number){
    if(!Number.isInteger(floor)||floor<0||floor>=this.plan.floors.length||this.moving||floor===this.floor)return false
    this.destination=floor
    this.direction=Math.sign(floor-this.floor)
    return true
  }
  ride(direction:number){
    const last=this.plan.floors.length-1
    const next=this.floor+(direction|| (this.floor===last?-1:this.floor===0?1:this.direction))
    return this.call(next)
  }
  step(dt:number){
    this.y=approach(this.y,this.plan.floors[this.destination],this.plan.speed*dt)
    if(!this.moving)this.floor=this.destination
  }
}
