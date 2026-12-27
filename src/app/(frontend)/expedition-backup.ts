'use server'

import { createHash, randomBytes } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import { validateSave } from '@/game/save'

const hash=(key:string)=> createHash('sha256').update(key).digest('hex')

export async function createBackup(input:unknown){
  const save=validateSave(input)
  if(!save)return {ok:false as const,message:'This save could not be validated.'}
  try{
    const code=randomBytes(24).toString('base64url'), key=hash(code)
    const payload=await getPayload({config})
    await payload.create({collection:'expedition-backups',overrideAccess:false,depth:0,context:{expeditionKey:key},data:{recoveryHash:key,snapshot:JSON.parse(JSON.stringify(save))}})
    return {ok:true as const,code}
  }catch{return {ok:false as const,message:'Online backup unavailable. Your local save has not changed.'}}
}

export async function retrieveBackup(input:unknown){
  if(typeof input!=='string'||!/^[\w-]{32}$/.test(input))return {ok:false as const,message:'Enter the 32-character recovery code.'}
  try{
    const key=hash(input),payload=await getPayload({config})
    const {docs}=await payload.find({collection:'expedition-backups',overrideAccess:false,depth:0,limit:1,context:{expeditionKey:key},where:{recoveryHash:{equals:key}},select:{snapshot:true}})
    const save=validateSave(docs[0]?.snapshot)
    return save?{ok:true as const,save}:{ok:false as const,message:'No compatible backup found.'}
  }catch{return {ok:false as const,message:'Online backup unavailable. Your local save has not changed.'}}
}
