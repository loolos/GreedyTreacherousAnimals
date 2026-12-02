import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

// 每次构建一个版本号：CI 上用提交号，本地构建用时间戳；开发服务器是 'dev'。
function buildVersion(command: string): string {
  if (command !== 'build') return 'dev';
  const sha = process.env.GITHUB_SHA?.slice(0, 12);
  return sha ? `${sha}-${Date.now().toString(36)}` : `local-${Date.now().toString(36)}`;
}

/** 写出 version.json，游戏靠它发现网站上有新版本（见 src/update/）。 */
function versionFile(version: string): Plugin {
  const body = () => JSON.stringify({ version, builtAt: new Date().toISOString() });
  return {
    name: 'gta-version-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: body() });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.split('?')[0]?.endsWith('/version.json')) return next();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(body());
      });
    },
  };
}

// GitHub Pages serves the site under /<repo>/, so every asset URL goes through
// import.meta.env.BASE_URL (see src/assets/resolver.ts).
export default defineConfig(({ command }) => {
  const version = buildVersion(command);
  return {
    base: '/GreedyTreacherousAnimals/',
    plugins: [react(), versionFile(version)],
    define: { __APP_VERSION__: JSON.stringify(version) },
    test: {
      include: ['tests/unit/**/*.test.ts'],
      environment: 'node',
    },
  };
});
