import {
  Home, FileText, Star, CheckSquare, Tag, Calendar, Sparkles, Paperclip,
  LayoutTemplate, SlidersHorizontal, Trash2, type LucideIcon,
} from 'lucide-react'
import type { View } from '@/store/uiStore'

export type NavItem = { view: View; label: string; icon: LucideIcon; testId?: string }

/** Grupo principal del panel "Calma" (Phase 20). */
export const PRIMARY_NAV: NavItem[] = [
  { view: 'home', label: 'Inicio', icon: Home },
  { view: 'all-notes', label: 'Notas', icon: FileText },
  { view: 'favorites', label: 'Favoritos', icon: Star },
  { view: 'tasks', label: 'Tareas', icon: CheckSquare },
]

/** Grupo plegable "Organizar": lo secundario. */
export const ORGANIZE_NAV: NavItem[] = [
  { view: 'tags-view', label: 'Etiquetas', icon: Tag },
  { view: 'calendar', label: 'Calendario', icon: Calendar },
  { view: 'ai-assistant', label: 'Asistente IA', icon: Sparkles },
  { view: 'files', label: 'Archivos', icon: Paperclip },
  { view: 'templates', label: 'Plantillas', icon: LayoutTemplate },
  { view: 'advanced-search', label: 'Búsqueda avanzada', icon: SlidersHorizontal },
  { view: 'trash', label: 'Papelera', icon: Trash2 },
]
