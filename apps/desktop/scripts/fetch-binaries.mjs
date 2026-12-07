import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const binDir = path.resolve(__dirname, '../resources/bin');
fs.mkdirSync(binDir, { recursive: true });

function readFlag(name) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length).trim() : undefined;
}

const force = process.argv.includes('--force');
const platform = readFlag('platform') || process.platform;
const arch = readFlag('arch') || process.arch;

if (platform !== 'win32' && platform !== 'linux') {
  throw new Error(`Unsupported platform for fetch-binaries: ${platform}`);
}

const exe = (name) => (platform === 'win32' ? `${name}.exe` : name);

async function downloadFile(url, destPath) {
  console.log(`[desktop] Downloading ${url}`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`Failed to download ${url} (${res.status} ${res.statusText})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

function findFilesRecursive(rootDir, targetNames) {
  const found = new Map();
  const wanted = new Set(targetNames);

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && wanted.has(entry.name) && !found.has(entry.name)) {
        found.set(entry.name, fullPath);
      }
    }
  };

  walk(rootDir);
  return found;
}

function extractArchive(archivePath, extractDir) {
  if (platform === 'win32') {
    execFileSync('tar.exe', ['-xf', archivePath, '-C', extractDir], { stdio: 'inherit' });
    return;
  }
  if (archivePath.endsWith('.tar.xz')) {
    execFileSync('tar', ['-xJf', archivePath, '-C', extractDir], { stdio: 'inherit' });
    return;
  }
  if (archivePath.endsWith('.zip')) {
    execFileSync('unzip', ['-o', '-q', archivePath, '-d', extractDir], { stdio: 'inherit' });
    return;
  }
  throw new Error(`Unsupported archive format: ${archivePath}`);
}

function markExecutable(filePath) {
  if (platform !== 'win32') {
    fs.chmodSync(filePath, 0o755);
  }
}

async function ensureYtdlp() {
  const outName = exe('yt-dlp');
  const outPath = path.join(binDir, outName);
  if (!force && fs.existsSync(outPath)) {
    console.log(`[desktop] Skipping existing ${outName}`);
    return;
  }

  const url =
    platform === 'win32'
      ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
      : arch === 'arm64'
        ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64'
        : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';

  const bytes = await downloadFile(url, outPath);
  markExecutable(outPath);
  console.log(`[desktop] Bundled ${outName} (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
}

async function ensureFfmpegAndFfprobe() {
  const ffmpegName = exe('ffmpeg');
  const ffprobeName = exe('ffprobe');
  const ffmpegDest = path.join(binDir, ffmpegName);
  const ffprobeDest = path.join(binDir, ffprobeName);

  if (!force && fs.existsSync(ffmpegDest) && fs.existsSync(ffprobeDest)) {
    console.log(`[desktop] Skipping existing ${ffmpegName} and ${ffprobeName}`);
    return ffmpegDest;
  }

  const url =
    platform === 'win32'
      ? 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip'
      : arch === 'arm64'
        ? 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-linuxarm64-gpl.tar.xz'
        : 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-linux64-gpl.tar.xz';

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ktv-ffmpeg-'));
  try {
    const archivePath = path.join(tmpDir, path.basename(new URL(url).pathname));
    await downloadFile(url, archivePath);

    const extractDir = path.join(tmpDir, 'extracted');
    fs.mkdirSync(extractDir, { recursive: true });
    extractArchive(archivePath, extractDir);

    const found = findFilesRecursive(extractDir, [ffmpegName, ffprobeName]);
    for (const [name, dest] of [
      [ffmpegName, ffmpegDest],
      [ffprobeName, ffprobeDest],
    ]) {
      const src = found.get(name);
      if (!src) {
        throw new Error(`Could not find ${name} inside FFmpeg archive`);
      }
      fs.copyFileSync(src, dest);
      markExecutable(dest);
      const sizeMb = (fs.statSync(dest).size / 1024 / 1024).toFixed(1);
      console.log(`[desktop] Bundled ${name} (${sizeMb} MB)`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  return ffmpegDest;
}

async function ensureDeno() {
  const denoName = exe('deno');
  const denoDest = path.join(binDir, denoName);
  if (!force && fs.existsSync(denoDest)) {
    console.log(`[desktop] Skipping existing ${denoName}`);
    return;
  }

  const url =
    platform === 'win32'
      ? 'https://github.com/denoland/deno/releases/latest/download/deno-x86_64-pc-windows-msvc.zip'
      : arch === 'arm64'
        ? 'https://github.com/denoland/deno/releases/latest/download/deno-aarch64-unknown-linux-gnu.zip'
        : 'https://github.com/denoland/deno/releases/latest/download/deno-x86_64-unknown-linux-gnu.zip';

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ktv-deno-'));
  try {
    const archivePath = path.join(tmpDir, path.basename(new URL(url).pathname));
    await downloadFile(url, archivePath);

    const extractDir = path.join(tmpDir, 'extracted');
    fs.mkdirSync(extractDir, { recursive: true });
    extractArchive(archivePath, extractDir);

    const found = findFilesRecursive(extractDir, [denoName]);
    const src = found.get(denoName);
    if (!src) {
      throw new Error(`Could not find ${denoName} inside Deno archive`);
    }
    fs.copyFileSync(src, denoDest);
    markExecutable(denoDest);
    const sizeMb = (fs.statSync(denoDest).size / 1024 / 1024).toFixed(1);
    console.log(`[desktop] Bundled ${denoName} (${sizeMb} MB)`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

await ensureYtdlp();
const ffmpegPath = await ensureFfmpegAndFfprobe();
await ensureDeno();

const filtersOut = execFileSync(ffmpegPath, ['-hide_banner', '-filters'], {
  encoding: 'utf8',
});
if (!/rubberband/i.test(filtersOut)) {
  throw new Error(`Bundled ffmpeg at ${ffmpegPath} does not include librubberband!`);
}
console.log('[desktop] Verified ffmpeg librubberband filter support');
