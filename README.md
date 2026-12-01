# NoteEvo

Bloc de notas para Windows, tranquilo y local. Sin cuentas, sin servidores:
tus notas se guardan en tu equipo y funciona sin internet.

- Notas con editor enriquecido (tablas, callouts, toggles, índice, Mermaid, backlinks)
- Libretas, etiquetas, favoritos, papelera e historial de versiones
- Tareas con calendario y recordatorios de Windows (7 días y 1 día antes)
- Plantillas, búsqueda, adjuntos e imágenes
- Copia de seguridad en un archivo `.zip` (Ajustes → Datos)
- IA opcional (resumir, mejorar, chat, asistente) con tu propia clave gratuita de
  [Groq](https://console.groq.com/keys), guardada en el Administrador de credenciales de Windows

## Dónde están mis datos

`%APPDATA%\com.noteevo.desktop\` — la base `noteevo.db` y la carpeta `files\`.
Para moverlos a otro equipo usa **Ajustes → Datos → Exportar copia** y luego
**Restaurar copia** en el otro equipo.

## Desarrollo

Requisitos: Node 20+, Rust (stable MSVC) y Visual Studio Build Tools con
"Desarrollo de escritorio con C++".

```bash
npm install
npm run dev        # en el navegador (base sql.js en IndexedDB, solo para desarrollo)
npm run app:dev    # app de escritorio (Tauri) con recarga en vivo
npm run app:build  # instalador NSIS en src-tauri/target/release/bundle/nsis/
npm run test       # Vitest
npm run test:e2e   # Playwright (modo navegador)
```

> Si Windows tiene activado **Control Inteligente de Aplicaciones** (Smart App
> Control), bloquea los programas sin firma que genera la compilación de Rust.
> Para desarrollar hay que desactivarlo.

### Arquitectura

- `app/`, `components/`: interfaz (Next.js en export estático → `out/`).
- `lib/db/`: toda la persistencia (SQLite). Driver de Tauri en la app instalada,
  sql.js en el navegador y en los tests.
- `lib/local-api/`: IA e importación como handlers locales (`localFetch`).
- `src-tauri/`: contenedor de escritorio (Rust): plugins, protocolo `nefile` para
  servir archivos locales, clave de IA en el almacén seguro y bandeja del sistema.
