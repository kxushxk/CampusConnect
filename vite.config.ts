import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: [
      { find: /^@\/assets\//, replacement: `${path.resolve(__dirname, "./src/assets")}/` },
      { find: /^@\/components\//, replacement: `${path.resolve(__dirname, "./src/assets/components")}/` },
      { find: /^@\/contexts\//, replacement: `${path.resolve(__dirname, "./src/assets/contexts")}/` },
      { find: /^@\/hooks\//, replacement: `${path.resolve(__dirname, "./src/assets/hooks")}/` },
      { find: /^@\/integrations\//, replacement: `${path.resolve(__dirname, "./src/assets/integration")}/` },
      { find: /^@\/integration\//, replacement: `${path.resolve(__dirname, "./src/assets/integration")}/` },
      { find: /^@\/lib\//, replacement: `${path.resolve(__dirname, "./src/assets/lib")}/` },
      { find: /^@\/pages\//, replacement: `${path.resolve(__dirname, "./src/assets/pages")}/` },
      {
        find: "@",
        replacement: path.resolve(__dirname, "./src"),
      },
    ],
  },
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(
      process.env.VITE_API_BASE_URL || 'https://api.sistcampusconnect.com'
    ),
    'import.meta.env.VITE_APP_NAME': JSON.stringify(
      process.env.VITE_APP_NAME || 'SIST Campus Connect'
    ),
  },
}));
