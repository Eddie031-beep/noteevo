import type { NextConfig } from "next";

// NoteEvo de escritorio: export estático (out/) que Tauri empaqueta.
// Sin servidor: nada de API routes, middleware ni rutas dinámicas.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
