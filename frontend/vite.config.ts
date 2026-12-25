import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pictures, readPictures } from './pictures';

export default defineConfig(async () => {
  const manifest = await readPictures();
  return {
    plugins: [react(), pictures(manifest)],
    define: { __PICTURES__: JSON.stringify(manifest) },
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:4000',
        '/uploads': 'http://localhost:4000',
      },
    },
  };
});
