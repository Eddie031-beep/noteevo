mod files;
mod nav;
mod secrets;
mod tray;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Una sola instancia: abrir NoteEvo otra vez enfoca la ventana existente
        // (evita dos procesos escribiendo la misma base).
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.show();
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .register_uri_scheme_protocol("nefile", |ctx, request| {
            files::serve(ctx.app_handle(), request)
        })
        .invoke_handler(tauri::generate_handler![
            secrets::secret_get,
            secrets::secret_set,
            secrets::secret_delete,
            tray::set_close_to_tray,
            tray::exit_app,
        ])
        .setup(|app| {
            // La ventana se crea aquí (create: false en tauri.conf) para poder
            // vigilar su navegación: nunca debe salir de la app.
            let config = app
                .config()
                .app
                .windows
                .iter()
                .find(|w| w.label == "main")
                .cloned()
                .expect("falta la ventana main en tauri.conf.json");
            let handle = app.handle().clone();
            let dev = cfg!(debug_assertions);
            tauri::WebviewWindowBuilder::from_config(app.handle(), &config)?
                .on_navigation(move |url| match nav::classify(url, dev) {
                    nav::Nav::Allow => true,
                    nav::Nav::External => {
                        use tauri_plugin_opener::OpenerExt;
                        let _ = handle.opener().open_url(url.as_str(), None::<&str>);
                        false
                    }
                    nav::Nav::Block => false,
                })
                .build()?;
            tray::setup(app)?;
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar NoteEvo");
}
