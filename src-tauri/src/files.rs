//! Protocolo `nefile://` que sirve los archivos de $APPDATA/files.
//! En Windows WebView2 lo expone como `http://nefile.localhost/<ruta>`.

use std::path::{Component, Path, PathBuf};
use tauri::http::{Request, Response, StatusCode};
use tauri::{AppHandle, Manager, Runtime};

fn mime_for(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())
        .as_deref()
    {
        Some("png") => "image/png",
        Some("jpg") | Some("jpeg") => "image/jpeg",
        Some("gif") => "image/gif",
        Some("webp") => "image/webp",
        Some("svg") => "image/svg+xml",
        Some("pdf") => "application/pdf",
        Some("txt") | Some("md") => "text/plain; charset=utf-8",
        Some("mp3") => "audio/mpeg",
        Some("wav") => "audio/wav",
        Some("mp4") => "video/mp4",
        Some("webm") => "video/webm",
        _ => "application/octet-stream",
    }
}

/// Ruta relativa segura: sin `..`, raíces ni prefijos de unidad.
fn safe_relative(raw: &str) -> Option<PathBuf> {
    let decoded = percent_decode(raw.trim_start_matches('/'));
    let rel = PathBuf::from(decoded);
    if rel.as_os_str().is_empty() {
        return None;
    }
    if rel.components().all(|c| matches!(c, Component::Normal(_))) {
        Some(rel)
    } else {
        None
    }
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(b) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(b);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Cabeceras de todas las respuestas `nefile`. `sandbox` impide que un archivo
/// del usuario (p. ej. un SVG con <script>) ejecute código si llegara a abrirse
/// como documento; no afecta a <img>/<video>, que ignoran la CSP del recurso.
pub const SECURITY_HEADERS: [(&str, &str); 2] = [
    (
        "Content-Security-Policy",
        "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'",
    ),
    ("X-Content-Type-Options", "nosniff"),
];

fn status(code: StatusCode) -> Response<Vec<u8>> {
    Response::builder().status(code).body(Vec::new()).unwrap()
}

pub fn serve<R: Runtime>(app: &AppHandle<R>, request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let Some(rel) = safe_relative(request.uri().path()) else {
        return status(StatusCode::FORBIDDEN);
    };
    let Ok(base) = app.path().app_data_dir() else {
        return status(StatusCode::INTERNAL_SERVER_ERROR);
    };
    let full = base.join("files").join(&rel);
    match std::fs::read(&full) {
        Ok(bytes) => {
            let mut builder = Response::builder()
                .status(StatusCode::OK)
                .header("Content-Type", mime_for(&full))
                .header("Access-Control-Allow-Origin", "*");
            for (name, value) in SECURITY_HEADERS {
                builder = builder.header(name, value);
            }
            builder.body(bytes).unwrap()
        }
        Err(_) => status(StatusCode::NOT_FOUND),
    }
}

#[cfg(test)]
mod tests {
    use super::{safe_relative, SECURITY_HEADERS};

    #[test]
    fn respuestas_sin_scripts_ni_sniffing() {
        let csp = SECURITY_HEADERS
            .iter()
            .find(|(k, _)| *k == "Content-Security-Policy")
            .map(|(_, v)| *v)
            .expect("falta CSP");
        assert!(csp.starts_with("sandbox"), "un SVG abierto como documento no debe ejecutar scripts");
        assert!(csp.contains("default-src 'none'"));
        assert!(SECURITY_HEADERS.contains(&("X-Content-Type-Options", "nosniff")));
    }

    #[test]
    fn rechaza_rutas_que_salen_de_files() {
        assert!(safe_relative("/../secreto.txt").is_none());
        assert!(safe_relative("/images/../../x").is_none());
        assert!(safe_relative("/").is_none());
        assert!(safe_relative("/C:/Windows/win.ini").is_none());
    }

    #[test]
    fn acepta_rutas_normales_y_decodifica() {
        assert_eq!(
            safe_relative("/images/a%20b.png").unwrap(),
            std::path::PathBuf::from("images/a b.png")
        );
    }
}
