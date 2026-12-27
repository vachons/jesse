import type { Metadata } from 'next'
import Expedition from './expedition'

export const metadata:Metadata={title:'JESSE.EXE — Definitive Edition',description:'A pixel-art action adventure across the waterfall valleys of the Citadel.'}

export default function HomePage(){
  return <Expedition/>
}
