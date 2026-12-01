'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { LayoutGroup } from 'motion/react'
import {
  BookOpen, ChevronDown, ChevronLeft, ChevronRight, Monitor, Moon, Plus, Search, Settings, Sun, Upload,
} from 'lucide-react'
import { useNotebookStore } from '@/store/notebookStore'
import { useNoteStore } from '@/store/noteStore'
import { useUIStore, type View } from '@/store/uiStore'
import { useTagStore } from '@/store/tagStore'
import { useProfileStore } from '@/store/profileStore'
import { getNotebooks, getNotebookNoteCounts, createNotebook, deleteNotebook, updateNotebook } from '@/lib/db/notebooks'
import { getTags } from '@/lib/db/tags'
import { getPendingTaskCount } from '@/lib/db/tasks'
import { getProfile, updateProfile } from '@/lib/db/settings'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import ImportModal from '@/components/notes/ImportModal'
import { cn } from '@/lib/utils/cn'
import NotificationBell from './NotificationBell'
import { SidebarNavItem } from './SidebarNavItem'
import { NotebookRow } from './NotebookTree'
import { Collapse } from './Collapse'
import { PRIMARY_NAV, ORGANIZE_NAV } from './nav-config'

const LS_COLLAPSED = 'noteevo-sidebar-collapsed'
const LS_ORGANIZE = 'noteevo-sidebar-organize-open'

function GroupLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between px-3 pt-4 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-subtle', className)}>
      {children}
    </div>
  )
}

function FooterIcon({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          className="flex-1 flex justify-center p-2 rounded-control text-muted hover:text-foreground hover:bg-foreground/[0.04] transition-colors duration-(--motion-fast) cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

/** Panel izquierdo "Calma" (Phase 20). */
export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const {
    notebooks, setNotebooks, addNotebook, deleteNotebook: removeNotebook, renameNotebook,
    setSelectedNotebook, selectedNotebook,
  } = useNotebookStore()
  const { notes, selectedNote, setSelectedNote } = useNoteStore()
  const {
    currentView, setCurrentView, setSearchQuery, theme, setTheme,
    isSidebarCollapsed: collapsed, setSidebarCollapsed: setCollapsed, setCommandPaletteOpen,
  } = useUIStore()
  const { setTags } = useTagStore()
  const { profile, setProfile } = useProfileStore()

  const [organizeOpen, setOrganizeOpen] = useState(false)
  const [notebooksOpen, setNotebooksOpen] = useState(true)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [pendingCount, setPendingCount] = useState(0)
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [showInput, setShowInput] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)

  const accountName = profile?.display_name || 'NoteEvo'
  const accountInitials = (profile?.display_name || 'N').slice(0, 2).toUpperCase()

  useEffect(() => {
    getNotebooks().then(setNotebooks).catch(() => {})
    getTags().then(setTags).catch(() => {})
    getPendingTaskCount().then(setPendingCount).catch(() => {})
    getProfile()
      .then((p) => {
        if (!p) return
        setProfile(p)
        if (p.theme) setTheme(p.theme)
      })
      .catch(() => {})
  }, [setNotebooks, setTags, setProfile, setTheme])

  // Conteos por libreta: se recalculan cuando cambian libretas o notas cargadas.
  useEffect(() => {
    getNotebookNoteCounts().then(setCounts).catch(() => {})
  }, [notebooks, notes])

  // Preferencias de UI (solo cliente)
  useEffect(() => {
    try {
      const c = localStorage.getItem(LS_COLLAPSED)
      if (c !== null) setCollapsed(c === 'true')
      const o = localStorage.getItem(LS_ORGANIZE)
      if (o !== null) setOrganizeOpen(o === 'true')
    } catch { /* sin almacenamiento */ }
  }, [setCollapsed])

  useEffect(() => {
    try { localStorage.setItem(LS_COLLAPSED, String(collapsed)) } catch { /* noop */ }
  }, [collapsed])

  const toggleOrganize = () => {
    setOrganizeOpen((v) => {
      try { localStorage.setItem(LS_ORGANIZE, String(!v)) } catch { /* noop */ }
      return !v
    })
  }

  const goToDashboard = () => {
    if (pathname !== '/dashboard' && pathname !== '/dashboard/') router.push('/dashboard')
  }

  const handleNav = (view: View) => {
    setCurrentView(view)
    setSelectedNotebook(null)
    setSearchQuery('')
    goToDashboard()
  }

  const openNotebook = (id: string) => {
    const nb = notebooks.find((n) => n.id === id)
    if (!nb) return
    setSelectedNotebook(nb)
    setCurrentView('notebooks')
    setSearchQuery('')
    goToDashboard()
  }

  const handleCreate = async () => {
    if (!newName.trim()) return
    setCreating(true)
    try {
      const notebook = await createNotebook(newName.trim())
      addNotebook(notebook)
      setNewName('')
      setShowInput(false)
      setSelectedNotebook(notebook)
      setCurrentView('notebooks')
    } catch {
      // error silencioso
    } finally {
      setCreating(false)
    }
  }

  const themeIcon = theme === 'light' ? <Sun size={17} /> : theme === 'system' ? <Monitor size={17} /> : <Moon size={17} />
  const themeLabel = theme === 'light' ? 'Tema: claro' : theme === 'system' ? 'Tema: sistema' : 'Tema: oscuro'
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark'
    setTheme(next)
    updateProfile({ theme: next }).catch(() => {})
  }

  const onSettings = pathname?.startsWith('/dashboard/settings')
  const isActive = (view: View) => !onSettings && currentView === view

  return (
    <>
      <aside
        className={cn(
          'h-screen bg-panel border-r border-border flex flex-col shrink-0 transition-[width] duration-(--motion-slow) ease-(--ease-in-out)',
          collapsed ? 'w-14' : 'w-60'
        )}
      >
        {/* ── Cabecera ── */}
        <div className={cn('h-14 flex items-center shrink-0', collapsed ? 'justify-center px-2' : 'px-3 gap-1')}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-testid="account-menu-btn"
                aria-label={collapsed ? accountName : undefined}
                className={cn(
                  'flex items-center rounded-control transition-colors cursor-pointer min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                  collapsed ? 'justify-center p-1' : 'flex-1 gap-2.5 px-1.5 py-1.5 hover:bg-foreground/[0.04]'
                )}
              >
                <span className="w-7 h-7 rounded-control bg-accent flex items-center justify-center shrink-0 text-[11px] font-bold text-white">
                  {accountInitials}
                </span>
                {!collapsed && (
                  <>
                    <span className="text-sm font-semibold text-foreground flex-1 text-left truncate">{accountName}</span>
                    <ChevronDown size={14} className="shrink-0 text-subtle" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side={collapsed ? 'right' : 'bottom'} className="w-52">
              {collapsed && (
                <DropdownMenuItem onSelect={() => setCollapsed(false)}>
                  <ChevronRight size={15} /> Expandir panel
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => router.push('/dashboard/settings')}>
                <Settings size={15} /> Configuración
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setShowImportModal(true)}>
                <Upload size={15} /> Importar notas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {!collapsed && (
            <button
              type="button"
              aria-label="Plegar panel"
              title="Plegar panel"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-control text-subtle hover:text-foreground hover:bg-foreground/[0.04] transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {/* ── Buscar o ir a… (abre la paleta) ── */}
        <div className={cn('shrink-0 pb-2', collapsed ? 'px-2' : 'px-3')}>
          <button
            type="button"
            data-testid="sidebar-search"
            aria-label="Buscar o ir a… (Ctrl K)"
            onClick={() => setCommandPaletteOpen(true)}
            className={cn(
              'w-full flex items-center rounded-control bg-surface border border-border text-subtle hover:text-muted transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
              collapsed ? 'justify-center p-2' : 'gap-2 px-2.5 py-1.5'
            )}
          >
            <Search size={14} className="shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left text-[13px]">Buscar o ir a…</span>
                <kbd className="text-[10px] px-1.5 py-px rounded-item border border-border text-subtle font-sans">Ctrl K</kbd>
              </>
            )}
          </button>
        </div>

        {/* ── Navegación ── */}
        <LayoutGroup id="sidebar">
          <nav className="flex-1 overflow-y-auto px-2 pb-2 min-h-0">
            <div className="space-y-px">
              {PRIMARY_NAV.map((item) => (
                <SidebarNavItem
                  key={item.view}
                  icon={<item.icon size={17} />}
                  label={item.label}
                  active={isActive(item.view)}
                  collapsed={collapsed}
                  count={item.view === 'tasks' ? pendingCount : undefined}
                  onClick={() => handleNav(item.view)}
                />
              ))}
            </div>

            {/* Libretas */}
            {collapsed ? (
              <div className="mt-3 space-y-px">
                <SidebarNavItem
                  icon={<BookOpen size={17} />}
                  label="Libretas"
                  active={!onSettings && (currentView === 'notebooks' || currentView === 'notebooks-view')}
                  collapsed
                  onClick={() => { setCollapsed(false); setNotebooksOpen(true) }}
                />
              </div>
            ) : (
              <>
                <GroupLabel>
                  <span className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={notebooksOpen ? 'Plegar libretas' : 'Desplegar libretas'}
                      aria-expanded={notebooksOpen}
                      onClick={() => setNotebooksOpen((v) => !v)}
                      className="p-0.5 rounded-item hover:text-foreground cursor-pointer"
                    >
                      <ChevronRight size={11} className={cn('transition-transform duration-(--motion-base)', notebooksOpen && 'rotate-90')} />
                    </button>
                    <button type="button" onClick={() => handleNav('notebooks-view')} className="hover:text-foreground cursor-pointer uppercase tracking-[0.06em]">
                      Libretas
                    </button>
                  </span>
                  <button
                    type="button"
                    title="Nueva libreta"
                    aria-label="Nueva libreta"
                    data-testid="new-notebook-btn"
                    onClick={() => { setShowInput((v) => !v); setNotebooksOpen(true) }}
                    className="p-0.5 rounded-item hover:text-accent cursor-pointer"
                  >
                    <Plus size={13} />
                  </button>
                </GroupLabel>
                <Collapse open={showInput}>
                  <div className="flex gap-1 px-1 pb-1">
                    <input
                      type="text"
                      data-testid="notebook-name-input"
                      placeholder="Nombre de la libreta"
                      aria-label="Nombre de la libreta"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreate()
                        if (e.key === 'Escape') { setShowInput(false); setNewName('') }
                      }}
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 text-sm bg-surface border border-border rounded-control outline-none text-foreground focus:border-accent/50"
                    />
                    <button
                      type="button"
                      data-testid="notebook-create-submit"
                      onClick={handleCreate}
                      disabled={creating}
                      className="px-2.5 py-1 bg-accent text-white text-xs font-medium rounded-control hover:bg-accent-light disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      Crear
                    </button>
                  </div>
                </Collapse>
                <Collapse open={notebooksOpen}>
                  <div className="space-y-px">
                    {notebooks.map((nb) => (
                      <NotebookRow
                        key={nb.id}
                        notebook={nb}
                        count={counts[nb.id] ?? 0}
                        active={!onSettings && currentView === 'notebooks' && selectedNotebook?.id === nb.id}
                        activeNoteId={selectedNote?.id ?? null}
                        onOpen={() => openNotebook(nb.id)}
                        onOpenNote={(note) => { openNotebook(nb.id); setSelectedNote(note) }}
                        onRename={async (name) => { await updateNotebook(nb.id, name); renameNotebook(nb.id, name) }}
                        onDelete={async () => { await deleteNotebook(nb.id); removeNotebook(nb.id) }}
                      />
                    ))}
                    {notebooks.length === 0 && <p className="px-3 py-1 text-xs text-subtle">Sin libretas aún</p>}
                  </div>
                </Collapse>
              </>
            )}

            {/* Organizar */}
            {collapsed ? (
              <div className="mt-3 space-y-px">
                {ORGANIZE_NAV.map((item) => (
                  <SidebarNavItem
                    key={item.view}
                    icon={<item.icon size={17} />}
                    label={item.label}
                    active={isActive(item.view)}
                    collapsed
                    onClick={() => handleNav(item.view)}
                  />
                ))}
              </div>
            ) : (
              <>
                <GroupLabel className="pr-2">
                  <button
                    type="button"
                    aria-expanded={organizeOpen}
                    onClick={toggleOrganize}
                    className="flex items-center gap-1 hover:text-foreground cursor-pointer uppercase tracking-[0.06em]"
                  >
                    <ChevronRight size={11} className={cn('transition-transform duration-(--motion-base)', organizeOpen && 'rotate-90')} />
                    Organizar
                  </button>
                </GroupLabel>
                <Collapse open={organizeOpen}>
                  <div className="space-y-px">
                    {ORGANIZE_NAV.map((item) => (
                      <SidebarNavItem
                        key={item.view}
                        icon={<item.icon size={17} />}
                        label={item.label}
                        active={isActive(item.view)}
                        collapsed={false}
                        onClick={() => handleNav(item.view)}
                      />
                    ))}
                  </div>
                </Collapse>
              </>
            )}
          </nav>
        </LayoutGroup>

        {/* ── Pie: iconos ── */}
        <div className={cn('shrink-0 border-t border-border p-2 flex gap-1', collapsed && 'flex-col')}>
          <NotificationBell collapsed />
          <FooterIcon label={themeLabel} onClick={toggleTheme}>{themeIcon}</FooterIcon>
          <FooterIcon label="Configuración" onClick={() => router.push('/dashboard/settings')}>
            <Settings size={17} className={onSettings ? 'text-accent' : undefined} />
          </FooterIcon>
        </div>
      </aside>

      {showImportModal && <ImportModal onClose={() => setShowImportModal(false)} />}
    </>
  )
}
