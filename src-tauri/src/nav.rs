//! La ventana principal solo puede navegar dentro de NoteEvo. Los enlaces
//! externos (http/https) se abren en el navegador del sistema y cualquier otra
//! navegación (p. ej. a http://nefile.localhost, que sirve archivos del
//! usuario) se bloquea: un adjunto nunca debe reemplazar la app.

use tauri::Url;

#[derive(Debug, PartialEq, Eq)]
pub enum Nav {
    Allow,
    External,
    Block,
}

pub fn classify(url: &Url, dev: bool) -> Nav {
    match url.scheme() {
        "tauri" => Nav::Allow,
        "about" if url.as_str() == "about:blank" => Nav::Allow,
        "http" | "https" => {
            let host = url.host_str().unwrap_or("");
            if host == "tauri.localhost" {
                return Nav::Allow;
            }
            if dev && host == "localhost" && url.port() == Some(3000) {
                return Nav::Allow;
            }
            if host == "localhost" || host.ends_with(".localhost") || host == "127.0.0.1" {
                return Nav::Block;
            }
            Nav::External
        }
        _ => Nav::Block,
    }
}

#[cfg(test)]
mod tests {
    use super::{classify, Nav};
    use tauri::Url;

    fn u(s: &str) -> Url {
        Url::parse(s).unwrap()
    }

    #[test]
    fn permite_la_app() {
        assert_eq!(classify(&u("http://tauri.localhost/dashboard/"), false), Nav::Allow);
        assert_eq!(classify(&u("tauri://localhost/dashboard/"), false), Nav::Allow);
        assert_eq!(classify(&u("http://localhost:3000/dashboard/"), true), Nav::Allow);
    }

    #[test]
    fn bloquea_archivos_locales_y_otros_puertos() {
        assert_eq!(classify(&u("http://nefile.localhost/attachments/x.svg"), false), Nav::Block);
        assert_eq!(classify(&u("http://localhost:3000/"), false), Nav::Block);
        assert_eq!(classify(&u("file:///C:/Windows/win.ini"), false), Nav::Block);
        assert_eq!(classify(&u("javascript:alert(1)"), false), Nav::Block);
    }

    #[test]
    fn abre_fuera_los_enlaces_externos() {
        assert_eq!(classify(&u("https://console.groq.com/keys"), false), Nav::External);
    }
}
