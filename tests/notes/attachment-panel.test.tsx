import { useRef } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import type { Attachment } from '@/types'

const getAttachments = vi.fn<(id: string) => Promise<Attachment[]>>()
const uploadAttachment = vi.fn()
vi.mock('@/lib/db/attachments', () => ({
  getAttachments: (id: string) => getAttachments(id),
  uploadAttachment: (...a: unknown[]) => uploadAttachment(...a),
  deleteAttachment: vi.fn(),
}))
vi.mock('@/components/files/DownloadButton', () => ({ default: () => null }))

import AttachmentPanel from '@/components/editor/AttachmentPanel'

const att = (id: string, name: string): Attachment => ({
  id, user_id: 'local', note_id: 'n1', file_name: name, file_type: 'application/pdf',
  file_size: 2048, storage_path: `attachments/${id}`, created_at: '',
})

function Harness() {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div ref={ref} data-testid="editor-area">
      <AttachmentPanel noteId="n1" dropTargetRef={ref} />
    </div>
  )
}

beforeEach(() => {
  getAttachments.mockReset()
  uploadAttachment.mockReset()
})

describe('Adjuntos discretos', () => {
  it('sin adjuntos no muestra la sección, pero el selector sigue disponible para Insertar', async () => {
    getAttachments.mockResolvedValue([])
    render(<Harness />)
    await act(async () => {})
    expect(screen.queryByText(/Archivos adjuntos/i)).toBeNull()
    expect(screen.queryByText(/Arrastra archivos/i)).toBeNull()
    expect(document.getElementById('attach-input-n1')).not.toBeNull()
  })

  it('con adjuntos muestra un chip por archivo', async () => {
    getAttachments.mockResolvedValue([att('a1', 'contrato.pdf'), att('a2', 'factura.pdf')])
    render(<Harness />)
    expect(await screen.findByText('contrato.pdf')).toBeInTheDocument()
    expect(screen.getByText('factura.pdf')).toBeInTheDocument()
    expect(screen.getAllByTestId('attachment-chip')).toHaveLength(2)
  })

  it('arrastrar archivos sobre la nota muestra el aviso y soltarlos los adjunta', async () => {
    getAttachments.mockResolvedValue([])
    uploadAttachment.mockResolvedValue(att('a3', 'foto.png'))
    render(<Harness />)
    await act(async () => {})
    const area = screen.getByTestId('editor-area')
    const file = new File(['x'], 'foto.png', { type: 'image/png' })
    const dataTransfer = { files: [file], types: ['Files'] }
    fireEvent.dragEnter(area, { dataTransfer })
    expect(screen.getByText('Suelta para adjuntar')).toBeInTheDocument()
    fireEvent.drop(area, { dataTransfer })
    // El chip de "subiendo" se reemplaza por el definitivo: esperar a este.
    const chip = await screen.findByTestId('attachment-chip')
    expect(chip).toHaveTextContent('foto.png')
    expect(uploadAttachment).toHaveBeenCalledWith('n1', file, expect.any(Function))
    expect(screen.queryByText('Suelta para adjuntar')).toBeNull()
  })

  it('mover una imagen dentro de la nota no se trata como adjunto', async () => {
    getAttachments.mockResolvedValue([])
    render(<Harness />)
    await act(async () => {})
    const area = screen.getByTestId('editor-area')
    const img = document.createElement('img')
    area.appendChild(img)
    // Chromium/WebView2 marca "Files" al arrastrar un <img> de la propia página.
    const dataTransfer = { files: [new File(['x'], 'foto.png', { type: 'image/png' })], types: ['Files', 'text/html'] }
    fireEvent.dragStart(img, { dataTransfer })
    fireEvent.dragEnter(area, { dataTransfer })
    expect(screen.queryByText('Suelta para adjuntar')).toBeNull()
    const dropped = fireEvent.drop(area, { dataTransfer })
    expect(dropped).toBe(true) // no se cancela: ProseMirror mueve la imagen
    expect(uploadAttachment).not.toHaveBeenCalled()
    fireEvent.dragEnd(img)
  })

  it('arrastrar texto (no archivos) no muestra el aviso', async () => {
    getAttachments.mockResolvedValue([])
    render(<Harness />)
    await act(async () => {})
    fireEvent.dragEnter(screen.getByTestId('editor-area'), { dataTransfer: { files: [], types: ['text/plain'] } })
    expect(screen.queryByText('Suelta para adjuntar')).toBeNull()
  })
})
