'use client'

import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { durations, easeOut } from '@/lib/motion/tokens'

/** Despliegue suave (altura + opacidad) para los grupos del panel. */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const reduce = usePrefersReducedMotion()
  if (reduce) return open ? <div>{children}</div> : null
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: durations.base, ease: easeOut }}
          style={{ overflow: 'hidden' }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
