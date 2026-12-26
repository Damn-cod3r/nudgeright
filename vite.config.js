import { defineConfig } from 'vite';
// Relative paths so the same build works in a sub-folder and inside an Android app.
export default defineConfig({ base: './', test: { include: ['tests/**/*.test.js'] } });
