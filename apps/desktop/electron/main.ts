import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BrowserWindow,
  Menu,
  type MenuItemConstructorOptions,
  app,
  dialog,
  powerSaveBlocker,
  shell,
} from 'electron';
import electronUpdater from 'electron-updater';
import { type RunningDaemon, startDaemon } from '@ktv/pi-daemon/daemon';

const { autoUpdater } = electronUpdater;

// Enable hands-free unmuted video playback just like Raspberry Pi Chromium Kiosk Mode
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow: BrowserWindow | null = null;
let runningDaemon: RunningDaemon | null = null;
let powerBlockerId: number | null = null;

let pendingUpdateVersion: string | null = null;
let initialUpdateTimeout: ReturnType<typeof setTimeout> | null = null;
let periodicUpdateInterval: ReturnType<typeof setInterval> | null = null;
let idleInstallInterval: ReturnType<typeof setInterval> | null = null;
let ytdlpUpdateInterval: ReturnType<typeof setInterval> | null = null;

type BundledBinaryName = 'yt-dlp' | 'ffmpeg' | 'ffprobe' | 'deno';

function findBundledBinaryPath(name: BundledBinaryName): string | null {
  const exe = process.platform === 'win32' ? `${name}.exe` : name;
  const candidates = [
    path.join(process.resourcesPath, 'bin', exe),
    path.join(__dirname, '..', 'resources', 'bin', exe),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      if (process.platform !== 'win32') {
        try {
          fs.chmodSync(candidate, 0o755);
        } catch {
          // Ignore chmod error on read-only AppImage mount
        }
      }
      return candidate;
    }
  }

  return null;
}

function resolveBundledBinary(name: BundledBinaryName): string {
  return findBundledBinaryPath(name) ?? name;
}

function readYtdlpVersion(binPath: string): string | null {
  try {
    const out = execFileSync(binPath, ['--version'], {
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    });
    return out.trim() || null;
  } catch {
    return null;
  }
}

function prepareWritableYtdlp(): string {
  const bundled = findBundledBinaryPath('yt-dlp');
  if (!bundled) return 'yt-dlp';

  const exe = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
  const targetDir = path.join(app.getPath('userData'), 'bin');
  const targetPath = path.join(targetDir, exe);

  try {
    fs.mkdirSync(targetDir, { recursive: true });

    let shouldCopy = !fs.existsSync(targetPath);
    if (!shouldCopy) {
      const bundledVer = readYtdlpVersion(bundled);
      const targetVer = readYtdlpVersion(targetPath);
      if (!targetVer || (bundledVer && bundledVer > targetVer)) {
        shouldCopy = true;
      }
    }

    if (shouldCopy) {
      fs.copyFileSync(bundled, targetPath);
    }

    if (process.platform !== 'win32') {
      try {
        fs.chmodSync(targetPath, 0o755);
      } catch {
        // Ignore
      }
    }

    return targetPath;
  } catch (err) {
    console.warn('[desktop] Could not stage writable yt-dlp copy:', err);
    return bundled;
  }
}

function runYtdlpSelfUpdate(ytdlpBin: string): void {
  if (!fs.existsSync(ytdlpBin)) return;

  try {
    const child = spawn(ytdlpBin, ['-U'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let logOut = '';
    child.stdout.on('data', (chunk: Buffer) => {
      logOut = (logOut + chunk.toString('utf8')).slice(-1000);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      logOut = (logOut + chunk.toString('utf8')).slice(-1000);
    });

    const timer = setTimeout(() => {
      child.kill();
    }, 90_000);

    child.on('error', (err) => {
      clearTimeout(timer);
      console.warn('[yt-dlp -U] failed to start:', err.message);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (logOut.trim()) {
        console.log(`[yt-dlp -U] exit=${code ?? 'unknown'}: ${logOut.trim()}`);
      }
    });
  } catch (err) {
    console.warn('[yt-dlp -U] error:', err);
  }
}

function isAutoUpdateSupported(): boolean {
  if (!app.isPackaged) return false;
  if (process.platform === 'linux' && !process.env.APPIMAGE) return false;
  return true;
}

function startIdleInstallWatcher(daemon: RunningDaemon): void {
  if (idleInstallInterval) {
    clearInterval(idleInstallInterval);
  }

  idleInstallInterval = setInterval(() => {
    const state = daemon.roomState.getState();
    if (state.status === 'idle' && state.currentItem === null && state.queue.length === 0) {
      if (idleInstallInterval) {
        clearInterval(idleInstallInterval);
        idleInstallInterval = null;
      }

      daemon.roomState.announce({
        level: 'info',
        title: '🔄 Updating Karawowke…',
        description: 'Back in a few seconds',
        durationMs: 5000,
      });

      setTimeout(() => {
        autoUpdater.quitAndInstall(true, true);
      }, 4000);
    }
  }, 30_000);
}

function setupAutoUpdates(daemon: RunningDaemon): void {
  if (!isAutoUpdateSupported()) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = console;

  autoUpdater.on('error', (err) => {
    console.warn('[autoUpdater] error:', err?.message ?? err);
  });

  autoUpdater.on('update-downloaded', (info) => {
    pendingUpdateVersion = info.version;
    console.log(`[autoUpdater] Downloaded update ${info.version}; waiting for idle room`);
    startIdleInstallWatcher(daemon);
  });

  const checkSilently = async (): Promise<void> => {
    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      console.warn('[autoUpdater] check failed:', err);
    }
  };

  initialUpdateTimeout = setTimeout(() => {
    void checkSilently();
  }, 15_000);

  periodicUpdateInterval = setInterval(() => {
    void checkSilently();
  }, 4 * 60 * 60 * 1000);
}

async function handleManualUpdateCheck(): Promise<void> {
  if (!isAutoUpdateSupported()) {
    await dialog.showMessageBox({
      type: 'info',
      title: 'Check for Updates',
      message: 'Automatic updates are only available in the installed app.',
      detail: `Current version: ${app.getVersion()}`,
    });
    return;
  }

  if (pendingUpdateVersion) {
    await dialog.showMessageBox({
      type: 'info',
      title: 'Update Ready',
      message: `Version ${pendingUpdateVersion} is ready to install.`,
      detail: 'It will install automatically when no song is playing.',
    });
    return;
  }

  try {
    const result = await autoUpdater.checkForUpdates();
    const nextVersion = result?.updateInfo?.version;
    if (nextVersion && nextVersion !== app.getVersion()) {
      await dialog.showMessageBox({
        type: 'info',
        title: 'Update Found',
        message: `Downloading version ${nextVersion}…`,
        detail: 'It will install automatically when no song is playing.',
      });
    } else {
      await dialog.showMessageBox({
        type: 'info',
        title: 'Up to Date',
        message: `You're on the latest version (${app.getVersion()}) ✅`,
      });
    }
  } catch {
    await dialog.showMessageBox({
      type: 'warning',
      title: 'Check for Updates',
      message: "Couldn't check for updates right now.",
      detail: "Make sure you're connected to the internet and try again.",
    });
  }
}

function clearBackgroundTimers(): void {
  if (initialUpdateTimeout) {
    clearTimeout(initialUpdateTimeout);
    initialUpdateTimeout = null;
  }
  if (periodicUpdateInterval) {
    clearInterval(periodicUpdateInterval);
    periodicUpdateInterval = null;
  }
  if (idleInstallInterval) {
    clearInterval(idleInstallInterval);
    idleInstallInterval = null;
  }
  if (ytdlpUpdateInterval) {
    clearInterval(ytdlpUpdateInterval);
    ytdlpUpdateInterval = null;
  }
}

function buildAppMenu(daemon: RunningDaemon): void {
  const settings = daemon.db.getAppSettings();
  const port = daemon.config.port;
  const lanUrl = daemon.lanIps[0]
    ? `http://${daemon.lanIps[0]}:${port}/remote?pin=${settings.roomPin}`
    : `http://127.0.0.1:${port}/remote?pin=${settings.roomPin}`;

  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Karawowke',
      submenu: [
        {
          label: 'Full Screen',
          accelerator: 'F11',
          click: () => {
            if (mainWindow) {
              mainWindow.setFullScreen(!mainWindow.isFullScreen());
            }
          },
        },
        {
          label: 'Open Phone Remote',
          click: () => void shell.openExternal(lanUrl),
        },
        {
          label: 'Connection Info',
          click: () => {
            void dialog.showMessageBox({
              type: 'info',
              title: 'Karawowke — Connection Info',
              message: 'Scan the QR code on the TV with your phone 📱',
              detail: [
                `Phone link: ${lanUrl}`,
                `Version: ${app.getVersion()}`,
                `Song downloads: ${daemon.preflight.ytdlpAvailable ? 'Working' : 'Not working'}`,
                `Key change: ${daemon.preflight.pitchShiftSupported ? 'Available' : 'Not available'}`,
              ].join('\n'),
            });
          },
        },
        {
          label: 'Open Songs Folder',
          click: () => void shell.openPath(daemon.config.cacheDir),
        },
        { type: 'separator' },
        {
          label: 'Reload TV Player',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => mainWindow?.reload(),
        },
        {
          label: 'Check for Updates…',
          click: () => void handleManualUpdateCheck(),
        },
        {
          label: `Version ${app.getVersion()}`,
          enabled: false,
        },
        { type: 'separator' },
        { role: 'quit', label: 'Quit Karawowke' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createAppWindow(): Promise<void> {
  const staticWebDir = path.join(__dirname, 'renderer');
  const cacheDir = path.join(app.getPath('userData'), 'ktv-cache');
  const port = Number.parseInt(process.env.PORT ?? '4000', 10) || 4000;

  const ytdlpBin = process.env.YTDLP_BIN?.trim() || prepareWritableYtdlp();
  const ffmpegBin = process.env.FFMPEG_BIN?.trim() || resolveBundledBinary('ffmpeg');
  const bundledDeno = findBundledBinaryPath('deno');
  const ytdlpJsRuntime =
    process.env.YTDLP_JS_RUNTIME?.trim() || (bundledDeno ? `deno:${bundledDeno}` : 'node');

  runningDaemon = await startDaemon({
    port,
    host: '0.0.0.0',
    cacheDir,
    staticWebDir,
    webPort: port,
    ytdlpBin,
    ytdlpJsRuntime,
    ffmpegBin,
    isDev: !app.isPackaged,
  });

  // Prevent TV / laptop display from dimming or sleeping mid-karaoke
  powerBlockerId = powerSaveBlocker.start('prevent-display-sleep');

  buildAppMenu(runningDaemon);

  const windowIconPath = path.join(__dirname, 'icon.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#11081f',
    title: 'Karawowke',
    ...(fs.existsSync(windowIconPath) ? { icon: windowIconPath } : {}),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}/player`);

  // Keep the user-writable yt-dlp binary fresh without requiring an app rebuild
  runYtdlpSelfUpdate(ytdlpBin);
  ytdlpUpdateInterval = setInterval(() => {
    runYtdlpSelfUpdate(ytdlpBin);
  }, 24 * 60 * 60 * 1000);

  setupAutoUpdates(runningDaemon);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single instance lock so double-clicking the app twice doesn't collide on port 4000
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  void app.whenReady().then(async () => {
    try {
      await createAppWindow();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      dialog.showErrorBox('Karawowke Startup Error', msg);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', async (event) => {
    clearBackgroundTimers();
    if (powerBlockerId !== null && powerSaveBlocker.isStarted(powerBlockerId)) {
      powerSaveBlocker.stop(powerBlockerId);
      powerBlockerId = null;
    }
    if (runningDaemon) {
      event.preventDefault();
      const daemonToStop = runningDaemon;
      runningDaemon = null;
      try {
        await daemonToStop.stop();
      } finally {
        app.quit();
      }
    }
  });
}
