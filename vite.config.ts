import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site under /<repo>/, so every asset URL goes through
// import.meta.env.BASE_URL (see src/assets/resolver.ts).
export default defineConfig({
  base: '/GreedyTreacherousAnimals/',
  plugins: [react()],
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
