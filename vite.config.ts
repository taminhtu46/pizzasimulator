import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {execSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import type {IncomingMessage, ServerResponse} from 'http';
import {defineConfig} from 'vite';

function createSourceZip(targetPath: string) {
  const pyScript = [
    'import os, zipfile',
    'out_zip = os.environ["ZIP_OUT"]',
    'exclude_dirs = {"node_modules", ".git", "dist", ".aistudio"}',
    'with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:',
    '    for root, dirs, files in os.walk("."):',
    '        dirs[:] = [d for d in dirs if d not in exclude_dirs]',
    '        for f in files:',
    '            if f.endswith(".zip"):',
    '                continue',
    '            full = os.path.join(root, f)',
    '            zf.write(full, os.path.relpath(full, "."))',
  ].join('\n');
  execSync('python3 -c ' + JSON.stringify(pyScript), {
    cwd: __dirname,
    env: {...process.env, ZIP_OUT: targetPath},
    stdio: 'ignore',
  });
}

function handleZipDownload(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const urlPath = (req.url || '').split('?')[0];
  if (urlPath !== '/pizza-simulator-source.zip' && urlPath !== '/download-zip') {
    next();
    return;
  }
  const publicZip = path.resolve(__dirname, 'public/pizza-simulator-source.zip');
  const tmpZip = '/tmp/pizza-simulator-source.zip';
  let zipPath = fs.existsSync(publicZip) ? publicZip : tmpZip;
  if (!fs.existsSync(zipPath)) {
    try {
      createSourceZip(tmpZip);
      zipPath = tmpZip;
    } catch {
      res.statusCode = 500;
      res.end('Failed to build source zip');
      return;
    }
  }
  const stat = fs.statSync(zipPath);
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="pizza-simulator-source.zip"');
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(zipPath).pipe(res);
}

export default defineConfig(() => {
  return {
    base: '/pizzasimulator/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'serve-source-zip',
        configureServer(server) {
          server.middlewares.use(handleZipDownload);
        },
        configurePreviewServer(server) {
          server.middlewares.use(handleZipDownload);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'dist' in process.env ? '' : 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, path.resolve(distDir, 'pizzasimulator/src/assets'), {
              recursive: true,
              force: true,
            });
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
