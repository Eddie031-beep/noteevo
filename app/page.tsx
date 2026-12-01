'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// Export estático: no hay redirect de servidor. Sin login, la app abre directo en el panel.
export default function Home() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/dashboard')
  }, [router])
  return null
}
