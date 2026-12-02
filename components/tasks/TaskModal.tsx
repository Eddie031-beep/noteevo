'use client'

import { Modal } from '@/components/ui/dialog'
import { useEffect, useRef, useState } from 'react'
import { X, Flag } from 'lucide-react'
import type { Task } from '@/types'
import { getAllNotesWithNotebook, type NoteWithNotebook } from '@/lib/db/notes'
import { useProfileStore } from '@/store/profileStore'
import { localDateKey } from '@/lib/tasks/when'
import DuePicker from './fields/DuePicker'
import TimePicker, { TIME_RANGE_ERROR } from './fields/TimePicker'
import PriorityPicker from './fields/PriorityPicker'
import NotePicker from './fields/NotePicker'
import PropertyChip from './fields/PropertyChip'

type Priority = Task['priority']

interface SaveData {
  title: string
  description: string
  due_date: string
  start_time: string | null
  end_time: string | null
  priority: Priority
  is_flagged: boolean
  note_id: string | null
}

interface Props {
  onClose: () => void
  onSave: (data: SaveData) => Promise<void>
  initialDate?: string
  initialStartTime?: string
  initialEndTime?: string
}

const SAVE_ERROR = 'No se pudo crear la tarea. Intenta de nuevo.'

export default function TaskModal({
  onClose, onSave, initialDate, initialStartTime, initialEndTime,
}: Props) {
  const weekStartsOn = useProfileStore((s) => s.profile?.week_starts_on ?? 1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState(initialDate ?? '')
  const [startTime, setStartTime] = useState(initialStartTime ?? '')
  const [endTime, setEndTime] = useState(initialEndTime ?? '')
  const [priority, setPriority] = useState<Priority>('medium')
  const [isFlagged, setIsFlagged] = useState(false)
  const [noteId, setNoteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [notes, setNotes] = useState<NoteWithNotebook[]>([])

  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  useEffect(() => {
    let active = true
    getAllNotesWithNotebook()
      .then((data) => { if (active) setNotes(data) })
      .catch(() => { /* sin notas para vincular: el chip lo dice */ })
    return () => { active = false }
  }, [])

  const timeRangeInvalid = !!startTime && !!endTime && endTime <= startTime
  const canSave = !!title.trim() && !saving && !timeRangeInvalid

  // Una hora necesita día: si no hay fecha, se usa hoy (hora local).
  const changeTime = (start: string, end: string) => {
    setStartTime(start)
    setEndTime(end)
    if (start && !dueDate) setDueDate(localDateKey(new Date()))
  }

  // Sin fecha no hay hora.
  const changeDate = (date: string) => {
    setDueDate(date)
    if (!date) { setStartTime(''); setEndTime('') }
  }

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    setSaveError(false)
    try {
      // Reloj literal (sin zona horaria): lo que el usuario elige se guarda tal cual.
      const startIso = dueDate && startTime ? `${dueDate}T${startTime}:00` : null
      const endIso = dueDate && endTime ? `${dueDate}T${endTime}:00` : null
      await onSave({
        title: title.trim(),
        description,
        due_date: dueDate,
        start_time: startIso,
        end_time: endIso,
        priority,
        is_flagged: isFlagged,
        note_id: noteId,
      })
      onClose()
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal dismissible={!saving} onClose={onClose} title="Nueva tarea" className="max-w-lg">
      <div className="flex items-center justify-between px-5 pt-4">
        <h2 className="text-xs font-medium text-subtle">Nueva tarea</h2>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="p-1 -mr-1 rounded-item text-muted hover:text-foreground hover:bg-foreground/5 transition cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="px-5 pt-2 pb-4">
        <input
          ref={titleRef}
          type="text"
          data-testid="task-title-input"
          aria-label="Título de la tarea"
          placeholder="¿Qué hay que hacer?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSave() } }}
          className="w-full bg-transparent text-lg font-semibold text-foreground outline-none placeholder:text-subtle"
        />
        <textarea
          aria-label="Descripción"
          placeholder="Añade detalles (opcional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="mt-1 w-full bg-transparent text-sm text-foreground outline-none resize-none placeholder:text-subtle leading-relaxed"
        />

        <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Propiedades de la tarea">
          <DuePicker value={dueDate} onChange={changeDate} weekStartsOn={weekStartsOn} />
          <TimePicker start={startTime} end={endTime} onChange={changeTime} />
          <PriorityPicker value={priority} onChange={setPriority} />
          <PropertyChip
            icon={Flag}
            name="Importante"
            label="Importante"
            aria-label="Importante"
            aria-pressed={isFlagged}
            active={isFlagged}
            iconClassName={isFlagged ? 'text-flag fill-flag' : undefined}
            onClick={() => setIsFlagged((f) => !f)}
          />
          <NotePicker notes={notes} value={noteId} onChange={setNoteId} />
        </div>

        {(timeRangeInvalid || saveError) && (
          <p role="alert" className="mt-3 text-xs text-danger">
            {timeRangeInvalid ? TIME_RANGE_ERROR : SAVE_ERROR}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-border">
        <span className="text-[11px] text-subtle">Enter para crear</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-sm text-muted hover:text-foreground rounded-control transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="task-submit"
            onClick={handleSave}
            disabled={!canSave}
            className="px-4 py-2 text-sm font-semibold bg-accent text-white rounded-control hover:bg-accent-light disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          >
            {saving ? 'Guardando…' : 'Crear tarea'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
