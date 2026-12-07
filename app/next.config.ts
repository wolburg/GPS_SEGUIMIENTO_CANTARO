import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir la demo en http://127.0.0.1 además de localhost (si no, el navegador no hidrata la app).
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
