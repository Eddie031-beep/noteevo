import { parseNoteIcon } from '@/lib/note-icons'

/** Icono de línea de una nota (o nada si no tiene). */
export default function NoteIcon({
  value,
  size = 16,
  className,
}: {
  value: string | null | undefined
  size?: number
  className?: string
}) {
  const icon = parseNoteIcon(value)
  if (!icon) return null
  return <icon.Icon size={size} className={className} aria-label={icon.label} />
}
