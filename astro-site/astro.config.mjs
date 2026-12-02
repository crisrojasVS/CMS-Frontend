import { defineConfig } from 'astro/config';

// El CMS decide base y carpeta de salida segun el modo:
//  - vista previa : ASTRO_BASE=/preview  ASTRO_OUT=./dist-preview
//  - produccion   : ASTRO_BASE=/         ASTRO_OUT=./dist
export default defineConfig({
  output: 'static',
  base: process.env.ASTRO_BASE || '/',
  outDir: process.env.ASTRO_OUT || './dist',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
