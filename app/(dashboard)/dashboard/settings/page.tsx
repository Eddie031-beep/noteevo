'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User, Settings, Sparkles, HardDrive, ArrowLeft, Check, Loader2, Minus, Plus, Upload } from 'lucide-react'
import { getProfile, updateProfile } from '@/lib/db/settings'
import AiKeySettings from '@/components/settings/AiKeySettings'
import { Reveal } from '@/components/ui/reveal'
import BackupSettings from '@/components/settings/BackupSettings'
import { useProfileStore } from '@/store/profileStore'
import { useUIStore } from '@/store/uiStore'
import {
  EDITOR_FONTS,
  LINE_HEIGHT_OPTIONS,
  MIN_EDITOR_FONT_SIZE,
  MAX_EDITOR_FONT_SIZE,
  fontStackForKey,
} from '@/lib/constants/editor-fonts'

type Tab = 'perfil' | 'preferencias' | 'ia' | 'datos'

const LANGUAGES = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
  { value: 'pt', label: 'Português' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
]

const TIMEZONES = [
  'America/Panama',
  'America/Bogota',
  'America/Lima',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/Mexico_City',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/Madrid',
  'Europe/London',
  'Asia/Tokyo',
]

function SaveButton({
  saving,
  saved,
  onClick,
}: {
  saving: boolean
  saved: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white rounded-control text-sm font-medium hover:bg-accent-light disabled:opacity-60 transition cursor-pointer"
    >
      {saving && <Loader2 size={14} className="animate-spin" />}
      {!saving && saved && <Check size={14} />}
      {saved ? 'Guardado' : 'Guardar cambios'}
    </button>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const {
    setProfile: setStoreProfile,
    editorFontFamily,
    editorFontSize,
    editorLineHeight,
    setEditorFontFamily,
    setEditorFontSize,
    setEditorLineHeight,
  } = useProfileStore()
  const { setTheme: setStoreTheme, setImportOpen } = useUIStore()

  const [activeTab, setActiveTab] = useState<Tab>('perfil')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedTab, setSavedTab] = useState<Tab | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Perfil
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')

  // Preferencias
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark')
  const [language, setLanguage] = useState('es')
  const [timezone, setTimezone] = useState('America/Panama')

  useEffect(() => {
    getProfile()
      .then((p) => {
        setStoreProfile(p)
        setDisplayName(p.display_name ?? '')
        setBio(p.bio ?? '')
        setTheme(p.theme ?? 'dark')
        setStoreTheme(p.theme ?? 'dark')
        setLanguage(p.language ?? 'es')
        setTimezone(p.timezone ?? 'America/Panama')
      })
      .catch(() => setError('Error al cargar el perfil'))
      .finally(() => setLoading(false))
  }, [setStoreProfile])

  const showSaved = (tab: Tab) => {
    setSavedTab(tab)
    setTimeout(() => setSavedTab(null), 2000)
  }

  const savePerfil = async () => {
    setSaving(true)
    setError(null)
    try {
      const updated = await updateProfile({
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
      })
      setStoreProfile(updated)
      showSaved('perfil')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el perfil')
    } finally {
      setSaving(false)
    }
  }

  const savePreferencias = async () => {
    setSaving(true)
    setError(null)
    try {
      const updated = await updateProfile({ theme, language, timezone })
      setStoreProfile(updated)
      setStoreTheme(theme)
      showSaved('preferencias')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar las preferencias')
    } finally {
      setSaving(false)
    }
  }

  // Editor: cambios en vivo (el setter persiste en user_profiles y revierte si falla).
  const handleEditorFont = async (key: string) => {
    setError(null)
    try {
      await setEditorFontFamily(key)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la fuente del editor')
    }
  }

  const handleEditorSize = async (next: number) => {
    const clamped = Math.min(MAX_EDITOR_FONT_SIZE, Math.max(MIN_EDITOR_FONT_SIZE, next))
    if (clamped === editorFontSize) return
    setError(null)
    try {
      await setEditorFontSize(clamped)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el tamaño de texto')
    }
  }

  const handleEditorLineHeight = async (value: number) => {
    setError(null)
    try {
      await setEditorLineHeight(value)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el interlineado')
    }
  }

  const fontPreviewStack = fontStackForKey(editorFontFamily)

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'perfil', label: 'Perfil', icon: <User size={14} /> },
    { id: 'preferencias', label: 'Preferencias', icon: <Settings size={14} /> },
    { id: 'ia', label: 'IA', icon: <Sparkles size={14} /> },
    { id: 'datos', label: 'Datos', icon: <HardDrive size={14} /> },
  ]

  return (
    <Reveal className="min-h-full bg-background">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-1.5 text-muted hover:text-foreground hover:bg-surface rounded-control transition cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Configuración</h1>
            <p className="text-xs text-muted mt-0.5">Personaliza NoteEvo en este equipo</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-surface rounded-card mb-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-control text-sm font-medium transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-elevated text-foreground shadow-sm'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="animate-spin text-muted" />
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-5 px-4 py-3 bg-danger/10 border border-danger/20 rounded-control text-sm text-danger">
                {error}
              </div>
            )}

            {/* ── Perfil ── */}
            {activeTab === 'perfil' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Nombre visible
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Tu nombre"
                    maxLength={60}
                    className="w-full px-3 py-2.5 bg-surface border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition"
                    style={{ color: 'var(--color-foreground)' }}
                  />
                </div>

                {/* Bio */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Cuéntanos algo sobre ti..."
                    maxLength={200}
                    rows={3}
                    className="w-full px-3 py-2.5 bg-surface border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition resize-none"
                    style={{ color: 'var(--color-foreground)' }}
                  />
                  <p className="text-xs text-subtle mt-1 text-right">{bio.length}/200</p>
                </div>

                <SaveButton saving={saving} saved={savedTab === 'perfil'} onClick={savePerfil} />
              </div>
            )}

            {/* ── Preferencias ── */}
            {activeTab === 'preferencias' && (
              <div className="space-y-6">
                {/* Tema */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-3">Tema</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { value: 'dark', label: 'Oscuro' },
                        { value: 'light', label: 'Claro' },
                        { value: 'system', label: 'Sistema' },
                      ] as const
                    ).map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setTheme(value)}
                        className={`py-3 px-4 rounded-control border text-sm font-medium transition cursor-pointer ${
                          theme === value
                            ? 'border-accent bg-accent/10 text-accent'
                            : 'border-border bg-surface text-muted hover:text-foreground'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Idioma */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Idioma</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2.5 bg-surface border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition cursor-pointer"
                    style={{ color: 'var(--color-foreground)', backgroundColor: 'var(--color-surface)' }}
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Zona horaria */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Zona horaria
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3 py-2.5 bg-surface border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition cursor-pointer"
                    style={{ color: 'var(--color-foreground)', backgroundColor: 'var(--color-surface)' }}
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ── Editor: tipografía ── */}
                <div className="pt-2 border-t border-border">
                  <label className="block text-sm font-medium text-foreground mb-1">Editor</label>
                  <p className="text-xs text-muted mb-4">
                    Tipografía del cuerpo de tus notas. Los cambios se aplican al instante.
                  </p>

                  {/* Familia */}
                  <div className="mb-5">
                    <p className="text-xs font-medium text-muted mb-2">Fuente</p>
                    <div className="grid grid-cols-3 gap-2">
                      {EDITOR_FONTS.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => handleEditorFont(f.key)}
                          style={{ fontFamily: f.stack }}
                          className={`py-2.5 px-3 rounded-control border text-sm transition cursor-pointer truncate ${
                            editorFontFamily === f.key
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-border bg-surface text-muted hover:text-foreground'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tamaño */}
                  <div className="mb-5">
                    <p className="text-xs font-medium text-muted mb-2">Tamaño de texto</p>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="Reducir tamaño"
                        onClick={() => handleEditorSize(editorFontSize - 1)}
                        disabled={editorFontSize <= MIN_EDITOR_FONT_SIZE}
                        className="w-9 h-9 flex items-center justify-center rounded-control border border-border bg-surface text-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-16 text-center text-sm font-medium text-foreground tabular-nums">
                        {editorFontSize}px
                      </span>
                      <button
                        type="button"
                        aria-label="Aumentar tamaño"
                        onClick={() => handleEditorSize(editorFontSize + 1)}
                        disabled={editorFontSize >= MAX_EDITOR_FONT_SIZE}
                        className="w-9 h-9 flex items-center justify-center rounded-control border border-border bg-surface text-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <Plus size={15} />
                      </button>
                      <span
                        className="ml-2 text-foreground leading-none"
                        style={{ fontSize: `${editorFontSize}px`, fontFamily: fontPreviewStack }}
                      >
                        Aa
                      </span>
                    </div>
                  </div>

                  {/* Interlineado */}
                  <div>
                    <p className="text-xs font-medium text-muted mb-2">Interlineado</p>
                    <div className="grid grid-cols-3 gap-2">
                      {LINE_HEIGHT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleEditorLineHeight(opt.value)}
                          className={`py-2.5 px-3 rounded-control border text-sm font-medium transition cursor-pointer ${
                            editorLineHeight === opt.value
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-border bg-surface text-muted hover:text-foreground'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <SaveButton
                  saving={saving}
                  saved={savedTab === 'preferencias'}
                  onClick={savePreferencias}
                />
              </div>
            )}

            {/* ── Inteligencia artificial ── */}
            {activeTab === 'ia' && <AiKeySettings />}

            {/* ── Datos ── */}
            {activeTab === 'datos' && (
              <div className="space-y-4">
                <BackupSettings />
                <div className="p-4 bg-surface rounded-card border border-border">
                  <p className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Upload size={15} className="text-accent" />
                    Importar notas
                  </p>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    Trae notas desde archivos Markdown (.md) o Evernote (.enex) a una de tus libretas.
                  </p>
                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="mt-4 flex items-center gap-2 px-4 py-2.5 border border-border rounded-control text-sm text-muted hover:text-foreground transition cursor-pointer"
                  >
                    <Upload size={14} />
                    Importar notas
                  </button>
                </div>
              </div>
            )}
          </>

        )}
      </div>
    </Reveal>
  )
}
