# Karawowke — Dedicated Raspberry Pi Home KTV (Karaoke) System

A production-grade, self-hosted karaoke (KTV) appliance designed for a **dedicated Raspberry Pi 4 or 5 (64-bit Raspberry Pi OS)** connected via HDMI to a TV, paired with a Cloudflare Workers edge web app and zero-latency local video playback.

> **Audio Hardware Boundary**: Microphones are mixed externally via dedicated sound equipment/mixer. Karawowke outputs **backing track audio only** and intentionally implements zero microphone capture, WebRTC audio input, or browser vocal mixing.

---

## Architecture Overview

```text
Guest Phone (Wi-Fi / 5G)                    Cloudflare Edge (apps/web)
  └── /remote ────── HTTPS /api/search ───► Next.js App Router (vinext + Workers)
       │                                      ├── YouTube Data API v3 + 7-day KV Cache (SEARCH_CACHE)
       │                                      └── Quota-free fallback -> Pi /api/search-fallback
       │
       └── WSS (wss://api.<DOMAIN>/ws) ──► Cloudflare Tunnel (cloudflared)
                                              │
                                              ▼
                                    Raspberry Pi 4 / 5 (apps/pi-daemon :4000)
                                      ├── Single-source-of-truth WS Room State
                                      ├── SQLite metadata + 30GB LRU Cache Evictor
                                      ├── Concurrency=1 yt-dlp (H.264/AAC 1080p) + SponsorBlock
                                      ├── ffmpeg + librubberband Key/Pitch Shifting (-6..+6)
                                      └── HTTP Range /media/:videoId (Local Loopback Only!)
                                              ▲
                                              │ http://127.0.0.1:4000/media/:videoId
                                              │ (1080p video bytes NEVER leave the Pi)
                                    Chromium Kiosk Mode (/player on HDMI TV)
```

### Monorepo Structure

```text
/
├── pnpm-workspace.yaml
├── package.json
├── scripts/dev.mjs             # Cross-platform desktop dev launcher + LAN IP auto-detection
├── packages/
│   └── shared/                 # Zod schemas, strict videoId sanitization, WS event contracts
├── apps/
│   ├── web/                    # Next.js App Router on Cloudflare Workers (vinext + Tailwind v4)
│   └── pi-daemon/              # Node.js 22+ Fastify + ws + better-sqlite3 + yt-dlp + ffmpeg
└── infra/
    └── pi/                     # Raspberry Pi OS install.sh, systemd units, kiosk scripts, cloudflared
```

---

## 1. Desktop-First Testing (Windows, macOS & Linux)

You can test the entire stack—including scanning the TV QR code with your phone over home Wi-Fi—directly on your desktop before deploying to a Raspberry Pi.

### Prerequisites
- **Node.js 22+** and **pnpm** (`npm install -g pnpm`)
- **`yt-dlp`** and **`ffmpeg` (with `librubberband`)** on `PATH` (optional env overrides: `YTDLP_BIN`, `FFMPEG_BIN`):
  - **Windows**:
    ```powershell
    winget install yt-dlp.yt-dlp
    winget install Gyan.FFmpeg
    ```
  - **macOS**:
    ```bash
    brew install yt-dlp ffmpeg
    ```
  - **Linux / Raspberry Pi**:
    ```bash
    sudo apt install -y ffmpeg librubberband2
    pipx install "yt-dlp[default]"
    ```
  > If `ffmpeg` lacks `librubberband`, `pi-daemon` logs a warning on startup and sets `pitchShiftSupported: false` so the UI disables pitch buttons cleanly without crashing.

### Local Setup & LAN Phone Testing

1. **Install dependencies**:
   ```bash
   pnpm install
   pnpm --filter @ktv/shared build
   ```

2. **Optional local secrets**:
   - Copy `apps/pi-daemon/.env.example` → `apps/pi-daemon/.env` (default `CACHE_DIR=./.ktv-cache`; a hidden room key for the QR code is auto-generated on first boot unless `ROOM_PIN` is set).
   - Copy `apps/web/.dev.vars.example` → `apps/web/.dev.vars` and optionally add `YOUTUBE_API_KEY` (if omitted, `/api/search` automatically falls back to `pi-daemon`'s quota-free `yt-dlp` search).

3. **Start both `pi-daemon` and `web` concurrently**:
   ```bash
   pnpm dev
   ```
   The launcher binds `pi-daemon` to `0.0.0.0:4000`, binds `web` to `0.0.0.0:3000`, and prints your LAN IP URLs (e.g., `http://192.168.1.42:3000/remote`).

4. **Test TV + Phone**:
   - Open `http://localhost:3000/player` on your desktop monitor (TV view).
   - Notice the QR code automatically encodes your desktop's **LAN IP URL** with the hidden room key!
   - Scan the QR code with your phone on the same Wi-Fi network, enter your name, search a karaoke song, queue it, and control playback/volume/key/cheers live.

---

## 2. Cloudflare Workers & KV Setup (`apps/web`)

`apps/web` uses **`vinext`** + **`@cloudflare/vite-plugin`** + **`wrangler.jsonc`** (native cross-platform builds on Windows, macOS, and Linux—no WSL required).

### KV Namespace & Type Generation
The `ktv-search-cache` KV namespace is bound as `SEARCH_CACHE` in [`apps/web/wrangler.jsonc`](apps/web/wrangler.jsonc). If provisioning into a different Cloudflare account, run:

```bash
cd apps/web
npx wrangler kv namespace create ktv-search-cache --binding SEARCH_CACHE --update-config
pnpm cf:typegen
```

### Setting Production Secrets (Never Commit Secrets!)
Upload secrets to Cloudflare Workers using `wrangler secret put`:

```bash
cd apps/web
npx wrangler secret put YOUTUBE_API_KEY
npx wrangler secret put DAEMON_API_TOKEN
```

### Configuring Production Environment Variables
Before deploying to production, update `apps/web/wrangler.jsonc` (`vars.PI_DAEMON_API_URL`) and build-time public variables (`apps/web/.env.production` or CI env):
- `PI_DAEMON_API_URL=https://api.<YOUR_DOMAIN>` (used server-side by `/api/search` for Pi fallback & cache badges)
- `NEXT_PUBLIC_DAEMON_WS_URL=wss://api.<YOUR_DOMAIN>/ws`
- `NEXT_PUBLIC_DAEMON_API_URL=https://api.<YOUR_DOMAIN>`
- `NEXT_PUBLIC_LOCAL_DAEMON_URL=http://127.0.0.1:4000`
- `NEXT_PUBLIC_PUBLIC_WEB_URL=https://<YOUR_DOMAIN>`

### Preview & Deploy Commands
```bash
pnpm cf:typegen   # Regenerate cloudflare-env.d.ts from wrangler.jsonc
pnpm cf:preview   # Build and preview locally on workerd via Wrangler
pnpm cf:deploy    # Build and deploy to Cloudflare Workers
```

---

## 3. Desktop App Installer (Windows & Linux)

Karawowke ships as a self-contained installer with everything built in (`yt-dlp`, `ffmpeg` with key shifting, `ffprobe`, and `deno`). Users never need to install Node.js, pnpm, or command-line tools.

- **Windows**: Download `Karawowke-Setup-x.y.z.exe` from GitHub Releases and double-click it to install and launch.
  - Because the installer is not code-signed, Windows may show **"Windows protected your PC"** — click **More info → Run anyway**.
  - When Windows Firewall asks about network access, click **Allow** so phones on your Wi-Fi can connect.
- **Linux**: Download `Karawowke-x.y.z-x86_64.AppImage`, make it executable (`chmod +x Karawowke-*.AppImage`), and run it.
- **Automatic updates**: Installed apps check GitHub Releases automatically in the background and install updates by themselves when nothing is playing and the queue is empty (or the next time you close the app). `yt-dlp` also updates itself automatically.
- **Phones join by QR**: Scan the QR code on the TV screen, type your name, and start singing — no PIN needed.

### How to Publish an Update

1. Bump `"version"` in `apps/desktop/package.json` (for example, `1.1.1`).
2. Commit the change, tag it, and push the tag:
   ```bash
   git tag v1.1.1
   git push --tags
   ```
3. [`.github/workflows/build-desktop.yml`](.github/workflows/build-desktop.yml) builds the Windows setup `.exe` and Linux `.AppImage` and publishes a GitHub Release. Installed apps pick up the update within ~4 hours or on next launch.

### Build or Package Locally
```bash
# Run the Electron desktop app directly on this machine
pnpm desktop:start

# Bundle yt-dlp, ffmpeg, ffprobe, and deno into apps/desktop/resources/bin/
pnpm --filter @ktv/desktop fetch-binaries

# Package Windows NSIS installer (run on Windows)
pnpm desktop:win

# Package Linux AppImage (run on Linux, or via GitHub Actions)
pnpm desktop:linux
```

---

## 4. Raspberry Pi 4 / 5 Turnkey Appliance Setup (`infra/pi`)

On a fresh **64-bit Raspberry Pi OS (Bookworm or Trixie)** Desktop installation connected via HDMI to your TV:

1. **Clone this repository** onto the Pi (e.g. `~/karawowke`) and run the idempotent installer:
   ```bash
   KTV_DOMAIN="ktv.yourdomain.com" bash infra/pi/install.sh
   ```
   This installs Node.js 22 LTS, `pnpm`, `ffmpeg`, `librubberband2`, `yt-dlp` + `yt-dlp-ejs`, `cloudflared`, `unclutter`, builds `pi-daemon`, sets up `/etc/ktv/daemon.env`, installs `ktv-daemon.service`, schedules daily 04:00 AM `yt-dlp` auto-updates (`yt-dlp-update.timer`), and configures Chromium Kiosk autostart (Wayland `labwc`/`wayfire` + X11 fallback).

2. **Edit `/etc/ktv/daemon.env`**:
   - Set `DAEMON_API_TOKEN` (matching Cloudflare Workers secret) if using Cloudflare Workers search fallback.
   - `ROOM_PIN` is an optional hidden room key embedded in the TV QR code—leave it empty to auto-generate a random key.
   - Optionally configure `CACHE_DIR=/mnt/ktv-cache` (SSD/NVMe recommended) and `CACHE_MAX_GB=30`.
   - Optionally point `YTDLP_COOKIES_PATH` to exported YouTube cookies if needed.
   - Restart daemon: `sudo systemctl restart ktv-daemon`

3. **Connect Cloudflare Tunnel (`cloudflared`)** (zero port forwarding, CGNAT-safe):
   ```bash
   cloudflared tunnel login
   cloudflared tunnel create karawowke-pi
   cloudflared tunnel route dns karawowke-pi api.yourdomain.com
   ```
   Copy `infra/pi/cloudflared/config.example.yml` to `/etc/cloudflared/config.yml`, fill in your tunnel UUID and hostname, then install the boot service:
   ```bash
   sudo cloudflared service install
   sudo systemctl enable --now cloudflared
   ```

4. **Verify & Reboot**:
   ```bash
   curl -s http://127.0.0.1:4000/health | jq
   sudo reboot
   ```
   On boot, `ktv-daemon` starts, `start-kiosk.sh` waits until `http://127.0.0.1:4000/health` returns `200 OK`, disables screen blanking, hides the cursor, and launches Chromium fullscreen on `https://<YOUR_DOMAIN>/player`.

---

## 4. Verification Commands

```bash
pnpm typecheck    # Strict TypeScript check across all packages and apps
pnpm test         # Vitest unit tests (sanitization, LRU eviction, SponsorBlock, queue state, formatters)
pnpm build        # Production build of @ktv/shared, @ktv/pi-daemon, and @ktv/web (Cloudflare Workers)
```
