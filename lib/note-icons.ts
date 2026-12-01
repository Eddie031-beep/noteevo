import {
  FileText, Lightbulb, Target, BookOpen, Calendar, Briefcase, House, Star,
  Flag, Bookmark, Pin, Heart, Music, Camera, Plane, MapPin,
  ShoppingCart, Wallet, GraduationCap, Code, Palette, PenLine, ListChecks, Clock,
  Users, MessageSquare, Leaf, Dumbbell, Coffee, Gift, Rocket, Brain,
  type LucideIcon,
} from 'lucide-react'

/** Catálogo de iconos de línea para las notas (Phase 20: sustituye a los emojis). */
export const NOTE_ICONS: { key: string; label: string; Icon: LucideIcon }[] = [
  { key: 'file-text', label: 'Documento', Icon: FileText },
  { key: 'lightbulb', label: 'Idea', Icon: Lightbulb },
  { key: 'target', label: 'Objetivo', Icon: Target },
  { key: 'book-open', label: 'Libro', Icon: BookOpen },
  { key: 'calendar', label: 'Calendario', Icon: Calendar },
  { key: 'briefcase', label: 'Trabajo', Icon: Briefcase },
  { key: 'house', label: 'Casa', Icon: House },
  { key: 'star', label: 'Estrella', Icon: Star },
  { key: 'flag', label: 'Bandera', Icon: Flag },
  { key: 'bookmark', label: 'Marcador', Icon: Bookmark },
  { key: 'pin', label: 'Chincheta', Icon: Pin },
  { key: 'heart', label: 'Favorito', Icon: Heart },
  { key: 'music', label: 'Música', Icon: Music },
  { key: 'camera', label: 'Fotos', Icon: Camera },
  { key: 'plane', label: 'Viaje', Icon: Plane },
  { key: 'map-pin', label: 'Lugar', Icon: MapPin },
  { key: 'shopping-cart', label: 'Compras', Icon: ShoppingCart },
  { key: 'wallet', label: 'Finanzas', Icon: Wallet },
  { key: 'graduation-cap', label: 'Estudio', Icon: GraduationCap },
  { key: 'code', label: 'Código', Icon: Code },
  { key: 'palette', label: 'Diseño', Icon: Palette },
  { key: 'pen-line', label: 'Escritura', Icon: PenLine },
  { key: 'list-checks', label: 'Lista', Icon: ListChecks },
  { key: 'clock', label: 'Pendiente', Icon: Clock },
  { key: 'users', label: 'Personas', Icon: Users },
  { key: 'message-square', label: 'Conversación', Icon: MessageSquare },
  { key: 'leaf', label: 'Naturaleza', Icon: Leaf },
  { key: 'dumbbell', label: 'Ejercicio', Icon: Dumbbell },
  { key: 'coffee', label: 'Café', Icon: Coffee },
  { key: 'gift', label: 'Regalo', Icon: Gift },
  { key: 'rocket', label: 'Proyecto', Icon: Rocket },
  { key: 'brain', label: 'Aprendizaje', Icon: Brain },
]

const PREFIX = 'lucide:'
const BY_KEY = new Map(NOTE_ICONS.map((i) => [i.key, i]))

export function toNoteIconValue(key: string): string {
  return PREFIX + key
}

/** Valor guardado en notes.emoji → icono; null si está vacío, es un emoji antiguo o no existe. */
export function parseNoteIcon(value: string | null | undefined): (typeof NOTE_ICONS)[number] | null {
  if (!value || !value.startsWith(PREFIX)) return null
  return BY_KEY.get(value.slice(PREFIX.length)) ?? null
}
