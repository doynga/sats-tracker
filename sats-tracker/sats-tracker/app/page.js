'use client'
import dynamic from 'next/dynamic'

const SatsTracker = dynamic(() => import('../components/SatsTracker'), { ssr: false })

export default function Home() {
  return <SatsTracker />
}
