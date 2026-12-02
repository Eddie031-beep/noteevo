//! Icono en la bandeja del sistema: cerrar la ventana la oculta (para que los
//! recordatorios sigan llegando) y "Salir" cierra NoteEvo de verdad. En Ajustes
//! se puede elegir que cerrar la ventana salga de la app (`set_close_to_tray`).

use std::sync::atomic::{AtomicBool, Ordering};

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Emitter, Manager, Runtime, WindowEvent};

/// `true` (por defecto): cerrar la ventana la oculta en la bandeja.
static CLOSE_TO_TRAY: AtomicBool = AtomicBool::new(true);

/// La web lo fija al arrancar y cuando cambia el ajuste "Al cerrar la ventana".
#[tauri::command]
pub fn set_close_to_tray(enabled: bool) {
    CLOSE_TO_TRAY.store(enabled, Ordering::Relaxed);
}

/// Sale de NoteEvo después de que la web guardó lo pendiente.
#[tauri::command]
pub fn exit_app(app: AppHandle) {
    app.exit(0);
}

fn show_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

pub fn setup<R: Runtime>(app: &mut App<R>) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Abrir NoteEvo", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Salir", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;

    let mut builder = TrayIconBuilder::with_id("main")
        .tooltip("NoteEvo")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;

    if let Some(window) = app.get_webview_window("main") {
        let w = window.clone();
        window.on_window_event(move |event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if CLOSE_TO_TRAY.load(Ordering::Relaxed) {
                    api.prevent_close();
                    let _ = w.hide();
                } else {
                    // Sin bandeja: la web guarda lo pendiente y llama a
                    // `exit_app`. Si no responde en 3 s, se sale igual (el
                    // icono de la bandeja mantendría vivo el proceso).
                    api.prevent_close();
                    let _ = w.emit("noteevo://close-requested", ());
                    let app = w.app_handle().clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(std::time::Duration::from_secs(3));
                        app.exit(0);
                    });
                }
            }
        });
    }
    Ok(())
}
