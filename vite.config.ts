import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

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

/** 离线包里不放的文件：版本检查要走网络、service worker 自己、写给人看的说明和参考图。 */
const OFFLINE_SKIP = [/^version\.json$/, /^offline-manifest\.json$/, /^sw\.js$/, /\.md$/, /^assets\/reference\//];

/**
 * 构建完成后列出 dist 里的所有文件（路径、大小、内容哈希），写成 offline-manifest.json。
 * 菜单里的「离线下载」照着它把整个游戏存进浏览器（见 src/offline/）。
 */
function offlineManifest(version: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'gta-offline-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files: { path: string; size: number; hash: string }[] = [];
      const walk = (dir: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else {
            const path = relative(outDir, full).split(sep).join('/');
            if (OFFLINE_SKIP.some((re) => re.test(path))) continue;
            const data = readFileSync(full);
            files.push({ path, size: data.length, hash: createHash('sha1').update(data).digest('hex').slice(0, 16) });
          }
        }
      };
      walk(outDir);
      files.sort((a, b) => a.path.localeCompare(b.path));
      writeFileSync(join(outDir, 'offline-manifest.json'), JSON.stringify({ version, files }));
    },
  };
}

// GitHub Pages serves the site under /<repo>/, so every asset URL goes through
// import.meta.env.BASE_URL (see src/assets/resolver.ts).
export default defineConfig(({ command }) => {
  const version = buildVersion(command);
  return {
    base: '/GreedyTreacherousAnimals/',
    plugins: [react(), versionFile(version), offlineManifest(version)],
    define: { __APP_VERSION__: JSON.stringify(version) },
    test: {
      include: ['tests/unit/**/*.test.ts'],
      environment: 'node',
    },
  };
});
