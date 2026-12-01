'use client'

import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { downloadAttachment } from '@/lib/db/attachments'

/**
 * Descarga un adjunto con "Guardar como". Sustituye a <a href download>:
 * en la app de escritorio ese enlace apuntaba a nefile:// (otro origen) y
 * navegaba la ventana fuera de NoteEvo en vez de descargar.
 */
export default function DownloadButton({
  storagePath,
  fileName,
  className,
  iconSize,
}: {
  storagePath: string
  fileName: string
  className: string
  iconSize: number
}) {
  const onClick = async () => {
    try {
      const where = await downloadAttachment(storagePath, fileName)
      if (where) toast.success('Archivo guardado')
    } catch {
      toast.error('No se pudo guardar el archivo')
    }
  }
  return (
    <button type="button" title="Descargar" aria-label="Descargar" onClick={onClick} className={className}>
      <Download size={iconSize} />
    </button>
  )
}
