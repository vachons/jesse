import type { CollectionConfig } from 'payload'
import { validateSave } from '../game/save'

// The raw recovery key never reaches the collection. Only server actions can
// supply the capability context. Anonymous REST/GraphQL callers cannot list it.
export const ExpeditionBackups:CollectionConfig={
  slug:'expedition-backups',
  admin:{hidden:true},
  access:{
    create:({req})=>typeof req.context?.expeditionKey==='string',
    read:({req})=>typeof req.context?.expeditionKey==='string'?{recoveryHash:{equals:req.context.expeditionKey}}:false,
    update:()=>false,
    delete:()=>false,
  },
  fields:[
    {name:'recoveryHash',type:'text',required:true,unique:true,index:true,validate:(value:unknown)=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)||'Invalid recovery key'},
    {name:'snapshot',type:'json',required:true,validate:(value:unknown)=>!!validateSave(value)||'Invalid expedition save'},
  ],
  hooks:{beforeValidate:[({data,req})=>{
    if(data&&typeof req.context?.expeditionKey==='string'){
      data.recoveryHash=req.context.expeditionKey
      const snapshot=validateSave(data.snapshot)
      if(snapshot)data.snapshot=snapshot
    }
    return data
  }]},
}
