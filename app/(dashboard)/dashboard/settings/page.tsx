'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  User, Palette, PenLine, SlidersHorizontal, Sparkles, HardDrive, ArrowLeft, Check, Loader2, Minus, Plus, Upload,
} from 'lucide-react'
import { getProfile, updateProfile } from '@/lib/db/settings'
import { getNotebooks } from '@/lib/db/notebooks'
import AiKeySettings from '@/components/settings/AiKeySettings'
import BackupSettings from '@/components/settings/BackupSettings'
import { SettingRow, SettingSection, Segmented, Switch } from '@/components/settings/controls'
import { Reveal } from '@/components/ui/reveal'
import { useProfileStore } from '@/store/profileStore'
import { useUIStore } from '@/store/uiStore'
import { ACCENTS, UI_SIZES } from '@/lib/prefs/apply'
import {
  EDITOR_FONTS,
  LINE_HEIGHT_OPTIONS,
  MIN_EDITOR_FONT_SIZE,
  MAX_EDITOR_FONT_SIZE,
  fontStackForKey,
} from '@/lib/constants/editor-fonts'
import type { Notebook, UserProfile } from '@/types'

type Tab = 'perfil' | 'apariencia' | 'editor' | 'general' | 'ia' | 'datos'
type Prefs = Partial<Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>>

const ACCENT_OPTIONS = ACCENTS.map((a) => ({ ...a, swatch: `var(--swatch-${a.value})` }))

function SaveButton({ saving, saved, onClick }: { saving: boolean; saved: boolean; onClick: () => void }) {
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
    profile,
    setProfile: setStoreProfile,
    updatePrefs,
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
  const [savedPerfil, setSavedPerfil] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notebooks, setNotebooks] = useState<Notebook[]>([])

  // Perfil (se guarda con botón: es texto libre)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')

  useEffect(() => {
    getProfile()
      .then((p) => {
        setStoreProfile(p)
        setDisplayName(p.display_name ?? '')
        setBio(p.bio ?? '')
        setStoreTheme(p.theme ?? 'dark')
      })
      .catch(() => setError('Error al cargar el perfil'))
      .finally(() => setLoading(false))
    getNotebooks().then(setNotebooks).catch(() => {})
  }, [setStoreProfile, setStoreTheme])

  const savePerfil = async () => {
    setSaving(true)
    setError(null)
    try {
      const updated = await updateProfile({
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
      })
      setStoreProfile(updated)
      setSavedPerfil(true)
      setTimeout(() => setSavedPerfil(false), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el perfil')
    } finally {
      setSaving(false)
    }
  }

  /** Ajustes que se aplican al instante (sin botón Guardar). */
  const change = (patch: Prefs) => {
    setError(null)
    if (patch.theme) setStoreTheme(patch.theme)
    updatePrefs(patch).catch((err) => setError(err instanceof Error ? err.message : 'No se pudo guardar el ajuste'))
  }

  const runEditor = (fn: () => Promise<void>, fallback: string) => {
    setError(null)
    fn().catch((err) => setError(err instanceof Error ? err.message : fallback))
  }

  const handleEditorSize = (next: number) => {
    const clamped = Math.min(MAX_EDITOR_FONT_SIZE, Math.max(MIN_EDITOR_FONT_SIZE, next))
    if (clamped === editorFontSize) return
    runEditor(() => setEditorFontSize(clamped), 'Error al guardar el tamaño de texto')
  }

  const p = profile
  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'perfil', label: 'Perfil', icon: <User size={14} /> },
    { id: 'apariencia', label: 'Apariencia', icon: <Palette size={14} /> },
    { id: 'editor', label: 'Editor', icon: <PenLine size={14} /> },
    { id: 'general', label: 'General', icon: <SlidersHorizontal size={14} /> },
    { id: 'ia', label: 'IA', icon: <Sparkles size={14} /> },
    { id: 'datos', label: 'Datos', icon: <HardDrive size={14} /> },
  ]

  return (
    <Reveal className="min-h-full bg-background">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Cabecera */}
        <div className="flex items-center gap-3 mb-8">
          <button
            type="button"
            aria-label="Volver"
            onClick={() => router.back()}
            className="p-1.5 text-muted hover:text-foreground hover:bg-surface rounded-control transition cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Configuración</h1>
            <p className="text-xs text-muted mt-0.5">Personaliza NoteEvo en este equipo. Los cambios se aplican al instante.</p>
          </div>
        </div>

        {/* Pestañas */}
        <div className="flex flex-wrap gap-1 p-1 bg-surface border border-border rounded-card mb-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-control text-sm font-medium transition cursor-pointer ${
                activeTab === tab.id ? 'bg-elevated text-foreground shadow-float' : 'text-muted hover:text-foreground'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {loading || !p ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="animate-spin text-muted" />
          </div>
        ) : (
          <>
            {error && (
              <div role="alert" className="mb-5 px-4 py-3 bg-danger/10 border border-danger/20 rounded-control text-sm text-danger">
                {error}
              </div>
            )}

            {/* ── Perfil ── */}
            {activeTab === 'perfil' && (
              <div className="space-y-6">
                <div>
                  <label htmlFor="display-name" className="block text-sm font-medium text-foreground mb-1.5">Nombre visible</label>
                  <input
                    id="display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Tu nombre"
                    maxLength={60}
                    className="w-full px-3 py-2.5 bg-surface border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition"
                  />
                  <p className="text-xs text-subtle mt-1">Aparece arriba del panel izquierdo; sus iniciales forman el icono.</p>
                </div>
                <div>
                  <label htmlFor="bio" className="block text-sm font-medium text-foreground mb-1.5">Bio</label>
                  <textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Cuéntanos algo sobre ti..."
                    maxLength={200}
                    rows={3}
                    className="w-full px-3 py-2.5 bg-surface border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition resize-none"
                  />
                  <p className="text-xs text-subtle mt-1 text-right">{bio.length}/200</p>
                </div>
                <SaveButton saving={saving} saved={savedPerfil} onClick={savePerfil} />
              </div>
            )}

            {/* ── Apariencia ── */}
            {activeTab === 'apariencia' && (
              <div className="space-y-6">
                <SettingSection title="Colores">
                  <SettingRow label="Tema" stacked>
                    <Segmented
                      label="Tema"
                      value={p.theme ?? 'dark'}
                      options={[
                        { value: 'dark', label: 'Oscuro' },
                        { value: 'light', label: 'Claro' },
                        { value: 'system', label: 'Sistema' },
                      ]}
                      onChange={(theme) => change({ theme })}
                    />
                  </SettingRow>
                  <SettingRow label="Color de acento" hint="Botones, selección y detalles activos." stacked>
                    <Segmented label="Color de acento" value={p.accent ?? 'vino'} options={ACCENT_OPTIONS} onChange={(accent) => change({ accent })} />
                  </SettingRow>
                </SettingSection>
                <SettingSection title="Interfaz">
                  <SettingRow label="Tamaño de la interfaz" hint="Escala textos, iconos y espacios de toda la app." stacked>
                    <Segmented label="Tamaño de la interfaz" value={p.ui_size ?? 'normal'} options={UI_SIZES} onChange={(ui_size) => change({ ui_size })} />
                  </SettingRow>
                  <SettingRow label="Animaciones" hint="Reducidas quita la cortina y los movimientos, también si Windows las tiene activas.">
                    <Segmented
                      label="Animaciones"
                      value={p.motion ?? 'normal'}
                      options={[{ value: 'normal', label: 'Normales' }, { value: 'reducido', label: 'Reducidas' }]}
                      onChange={(motion) => change({ motion })}
                    />
                  </SettingRow>
                </SettingSection>
              </div>
            )}

            {/* ── Editor ── */}
            {activeTab === 'editor' && (
              <div className="space-y-6">
                <SettingSection title="Tipografía">
                  <SettingRow label="Fuente" stacked>
                    <div className="grid grid-cols-3 gap-2">
                      {EDITOR_FONTS.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          aria-pressed={editorFontFamily === f.key}
                          onClick={() => runEditor(() => setEditorFontFamily(f.key), 'Error al guardar la fuente del editor')}
                          style={{ fontFamily: f.stack }}
                          className={`py-2.5 px-3 rounded-control border text-sm transition cursor-pointer truncate ${
                            editorFontFamily === f.key
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-border bg-background text-muted hover:text-foreground'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </SettingRow>
                  <SettingRow label="Tamaño de texto">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Reducir tamaño"
                        onClick={() => handleEditorSize(editorFontSize - 1)}
                        disabled={editorFontSize <= MIN_EDITOR_FONT_SIZE}
                        className="w-8 h-8 flex items-center justify-center rounded-control border border-border bg-background text-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-12 text-center text-sm font-medium text-foreground tabular-nums">{editorFontSize}px</span>
                      <button
                        type="button"
                        aria-label="Aumentar tamaño"
                        onClick={() => handleEditorSize(editorFontSize + 1)}
                        disabled={editorFontSize >= MAX_EDITOR_FONT_SIZE}
                        className="w-8 h-8 flex items-center justify-center rounded-control border border-border bg-background text-muted hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                      <span className="ml-2 text-foreground leading-none" style={{ fontSize: `${editorFontSize}px`, fontFamily: fontStackForKey(editorFontFamily) }}>
                        Aa
                      </span>
                    </div>
                  </SettingRow>
                  <SettingRow label="Interlineado">
                    <Segmented
                      label="Interlineado"
                      value={editorLineHeight}
                      options={LINE_HEIGHT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                      onChange={(v) => runEditor(() => setEditorLineHeight(v), 'Error al guardar el interlineado')}
                    />
                  </SettingRow>
                </SettingSection>
                <SettingSection title="Escritura">
                  <SettingRow label="Ancho del texto" hint="Estrecho deja líneas más cortas y cómodas de leer.">
                    <Segmented
                      label="Ancho del texto"
                      value={p.editor_width ?? 'normal'}
                      options={[{ value: 'estrecho', label: 'Estrecho' }, { value: 'normal', label: 'Normal' }]}
                      onChange={(editor_width) => change({ editor_width })}
                    />
                  </SettingRow>
                  <SettingRow label="Corrector ortográfico" hint="Subraya las palabras mal escritas mientras escribes.">
                    <Switch label="Corrector ortográfico" checked={p.editor_spellcheck ?? true} onChange={(editor_spellcheck) => change({ editor_spellcheck })} />
                  </SettingRow>
                </SettingSection>
              </div>
            )}

            {/* ── General ── */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <SettingSection title="Inicio">
                  <SettingRow label="Al abrir" hint="Qué ves al abrir NoteEvo.">
                    <Segmented
                      label="Al abrir"
                      value={p.start_view ?? 'home'}
                      options={[{ value: 'home', label: 'Inicio' }, { value: 'last-note', label: 'Última nota' }]}
                      onChange={(start_view) => change({ start_view })}
                    />
                  </SettingRow>
                  <SettingRow label="Libreta por defecto" hint="Dónde van las notas de la captura rápida.">
                    <select
                      aria-label="Libreta por defecto"
                      value={p.default_notebook_id ?? ''}
                      onChange={(e) => change({ default_notebook_id: e.target.value || null })}
                      className="max-w-48 px-3 py-2 bg-background border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer"
                    >
                      <option value="">La última que usé</option>
                      {notebooks.map((nb) => (
                        <option key={nb.id} value={nb.id}>{nb.name}</option>
                      ))}
                    </select>
                  </SettingRow>
                  <SettingRow label="La semana empieza" hint="En el calendario.">
                    <Segmented
                      label="La semana empieza"
                      value={p.week_starts_on ?? 1}
                      options={[{ value: 1, label: 'Lunes' }, { value: 0, label: 'Domingo' }]}
                      onChange={(week_starts_on) => change({ week_starts_on: week_starts_on as 0 | 1 })}
                    />
                  </SettingRow>
                </SettingSection>

                <SettingSection title="Recordatorios">
                  <SettingRow label="Avisar 7 días antes" hint="Para tareas con fecha de vencimiento.">
                    <Switch label="Avisar 7 días antes" checked={p.remind_7d ?? true} onChange={(remind_7d) => change({ remind_7d })} />
                  </SettingRow>
                  <SettingRow label="Avisar 1 día antes">
                    <Switch label="Avisar 1 día antes" checked={p.remind_1d ?? true} onChange={(remind_1d) => change({ remind_1d })} />
                  </SettingRow>
                  <SettingRow label="Notificación de Windows" hint="Si está apagada, el aviso solo aparece en la campana.">
                    <Switch label="Notificación de Windows" checked={p.native_notifications ?? true} onChange={(native_notifications) => change({ native_notifications })} />
                  </SettingRow>
                </SettingSection>

                <SettingSection title="Ventana">
                  <SettingRow label="Al cerrar la ventana" hint="En la bandeja, los recordatorios siguen llegando.">
                    <Segmented
                      label="Al cerrar la ventana"
                      value={(p.close_to_tray ?? true) ? 'tray' : 'quit'}
                      options={[{ value: 'tray', label: 'Seguir en la bandeja' }, { value: 'quit', label: 'Salir' }]}
                      onChange={(v) => change({ close_to_tray: v === 'tray' })}
                    />
                  </SettingRow>
                </SettingSection>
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
