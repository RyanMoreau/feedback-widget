import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  if (mode === 'package') {
    return {
      build: {
        lib: {
          entry: {
            index: resolve(__dirname, 'src/index.ts'),
            schema: resolve(__dirname, 'src/schema.ts'),
          },
          formats: ['es'],
        },
        rollupOptions: {
          external: ['lit', 'lit/decorators.js', 'html-to-image', 'zod'],
          output: {
            entryFileNames: '[name].js',
          },
        },
      },
    };
  }

  return {
    // Demo playground build; kept out of dist/ so it never clobbers the package.
    build: {
      outDir: 'dist-demo',
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: {
        '/api': 'http://localhost:3001',
      },
    },
  };
});
