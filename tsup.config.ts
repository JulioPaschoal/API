import { defineConfig } from 'tsup';

export default defineConfig({
    entry: ['src/**/*.ts', '!src/**/*.d.ts'],
    format: ['esm'],
    target: 'es2023',
    outDir: 'dist',
    clean: true,
});
