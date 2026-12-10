const { app, BrowserWindow, ipcMain, shell, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const { exec } = require('child_process');

let autoUpdater = null;
try {
  const updaterModule = require('electron-updater');
  autoUpdater = updaterModule.autoUpdater || updaterModule;
  if (autoUpdater) {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: 'aloosh1s',
      repo: 'tahbeer-app'
    });
  }
} catch (err) {
  console.warn('[AutoUpdater] Module notice:', err.message);
}

let launcherWindow = null;
let mainWindow = null;
let activeTunnel = null;
let activeTunnelUrl = null;
let isServerStarted = false;

// Determine environment
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const appUrl = process.env.APP_URL || 'http://localhost:3000';
const GITHUB_REPO_OWNER = 'aloosh1s';
const GITHUB_REPO_NAME = 'tahbeer-app';

/**
 * Compare two semver strings
 * Returns: 1 if v1 > v2, -1 if v1 < v2, 0 if equal
 */
function compareSemVer(v1, v2) {
  const clean1 = (v1 || '').replace(/^v/, '').trim();
  const clean2 = (v2 || '').replace(/^v/, '').trim();
  const p1 = clean1.split('.').map((n) => parseInt(n, 10) || 0);
  const p2 = clean2.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
    const num1 = p1[i] || 0;
    const num2 = p2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

/**
 * Returns local network IPs (IPv4)
 */
function getNetworkDetails() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    const ifaceList = interfaces[name] || [];
    for (const net of ifaceList) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  const primaryIp = ips[0] || 'localhost';
  return {
    localUrl: 'http://localhost:3000',
    lanUrl: primaryIp !== 'localhost' ? `http://${primaryIp}:3000` : 'http://localhost:3000',
    domainUrl: 'http://tahbeer.local:3000',
    ips
  };
}

/**
 * Fetch latest release directly from GitHub API as a reliable first/fallback layer
 */
function fetchLatestGitHubRelease() {
  return new Promise((resolve) => {
    const options = {
      hostname: 'api.github.com',
      path: `/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`,
      headers: {
        'User-Agent': 'Tahbeer-Desktop-Launcher',
        'Accept': 'application/vnd.github.v3+json'
      }
    };

    const req = https.get(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          if (res.statusCode === 200) {
            const json = JSON.parse(data);
            const tag = json.tag_name || json.name || '';
            const version = tag.replace(/^v/, '').trim();
            const releaseNotes = json.body || '';
            const releaseUrl = json.html_url || `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
            
            // Find windows installer asset (.exe)
            let downloadUrl = releaseUrl;
            if (Array.isArray(json.assets)) {
              const exeAsset = json.assets.find(a => a.name && a.name.endsWith('.exe'));
              if (exeAsset && exeAsset.browser_download_url) {
                downloadUrl = exeAsset.browser_download_url;
              }
            }

            resolve({
              success: true,
              version,
              tag,
              releaseNotes,
              releaseUrl,
              downloadUrl,
              publishedAt: json.published_at
            });
          } else {
            resolve({ success: false, status: res.statusCode });
          }
        } catch (e) {
          resolve({ success: false, error: e.message });
        }
      });
    });

    req.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });

    req.setTimeout(5000, () => {
      req.destroy();
      resolve({ success: false, error: 'Timeout' });
    });
  });
}

/**
 * Starts the local production server in the background
 */
async function startEmbeddedServer() {
  if (isServerStarted) return true;
  
  // Configure writable UserData path in Windows/OS
  try {
    const userDataDir = path.join(app.getPath('userData'), 'data');
    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }
    process.env.TAHBEER_DATA_DIR = userDataDir;
  } catch (pathErr) {
    console.warn('[UserData Path] Notice:', pathErr.message);
  }

  const serverPath = path.join(__dirname, '../dist/server.cjs');
  if (fs.existsSync(serverPath)) {
    try {
      if (globalThis.__tahbeerStartServer) {
        await globalThis.__tahbeerStartServer();
      } else {
        process.env.NODE_ENV = 'production';
        process.env.PORT = '3000';
        require(serverPath);
      }
      isServerStarted = true;
      console.log('[Tahbeer Local Server] Backend listening on port 3000');
      return true;
    } catch (err) {
      console.error('[Tahbeer Local Server] Startup notice:', err.message);
    }
  }
  return false;
}

/**
 * Completely stops the local server
 */
async function stopEmbeddedServer() {
  if (globalThis.__tahbeerStopServer) {
    try {
      await globalThis.__tahbeerStopServer();
    } catch (e) {
      console.warn('[Server Stop] notice:', e?.message);
    }
  }
  isServerStarted = false;

  // Also close tunnel if active
  if (activeTunnel) {
    try {
      if (typeof activeTunnel.close === 'function') await activeTunnel.close();
    } catch (e) {}
    activeTunnel = null;
    activeTunnelUrl = null;
  }

  try {
    if (process.platform === 'win32') {
      exec('taskkill /F /IM cloudflared.exe /T', () => {});
    } else {
      exec('pkill -f cloudflared', () => {});
    }
  } catch (kErr) {}

  return true;
}

/**
 * Checks if http://localhost:3000 is accepting connections
 */
function waitForServer(port = 3000, maxRetries = 20, delay = 150) {
  return new Promise((resolve) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const req = http.get(`http://127.0.0.1:${port}/api/system/version-check`, (res) => {
        if (res.statusCode && res.statusCode < 500) {
          resolve(true);
        } else {
          if (attempts >= maxRetries) resolve(false);
          else setTimeout(check, delay);
        }
      });
      req.on('error', () => {
        if (attempts >= maxRetries) {
          resolve(false);
        } else {
          setTimeout(check, delay);
        }
      });
      req.setTimeout(350, () => {
        req.destroy();
        if (attempts >= maxRetries) {
          resolve(false);
        } else {
          setTimeout(check, delay);
        }
      });
    };
    check();
  });
}

function createLauncherWindow() {
  launcherWindow = new BrowserWindow({
    width: 520,
    height: 750,
    resizable: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    center: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  launcherWindow.loadFile(path.join(__dirname, 'launcher.html'));

  launcherWindow.once('ready-to-show', () => {
    launcherWindow.show();
  });

  launcherWindow.on('closed', () => {
    launcherWindow = null;
  });
}

async function createMainWindow(customUrl = null) {
  const targetUrl = customUrl || activeTunnelUrl || appUrl;
  
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.focus();
    return;
  }

  // Ensure local server is started
  startEmbeddedServer();

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: 'Tahbeer | نظام تحبير القرآني',
    autoHideMenuBar: true,
    backgroundColor: '#0B192C',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (targetUrl.includes('localhost') || targetUrl.includes('127.0.0.1')) {
    await waitForServer(3000, 20, 250);
  }

  mainWindow.loadURL(targetUrl).catch((err) => {
    console.warn('[MainWindow] Initial load warning, retrying in 1s:', err.message);
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(targetUrl);
      }
    }, 1000);
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(() => {
  createLauncherWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createLauncherWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (activeTunnel) {
      try { activeTunnel.close(); } catch (e) {}
    }
    stopEmbeddedServer();
    app.quit();
  }
});

// IPC Event Handlers
ipcMain.on('launcher:minimize', () => {
  if (launcherWindow) launcherWindow.minimize();
});

ipcMain.on('launcher:close', async () => {
  if (activeTunnel) {
    try { activeTunnel.close(); } catch (e) {}
  }
  await stopEmbeddedServer();
  if (launcherWindow) launcherWindow.close();
  app.quit();
});

ipcMain.handle('launcher:start-app', async () => {
  try {
    startEmbeddedServer();
    const ready = await waitForServer(3000, 35, 200);
    const targetUrl = 'http://localhost:3000';
    await shell.openExternal(targetUrl);
    return { success: true, url: targetUrl, isServerReady: ready };
  } catch (err) {
    console.error('[Launch App] Error:', err);
    return { success: false, error: err.message || 'تعذر تشغيل المنظومة' };
  }
});

ipcMain.handle('launcher:start-server', async () => {
  try {
    startEmbeddedServer();
    const ready = await waitForServer(3000, 30, 200);
    return { success: true, isRunning: ready };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('launcher:stop-server', async () => {
  try {
    await stopEmbeddedServer();
    return { success: true, isRunning: false };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('launcher:open-local-browser', async () => {
  try {
    await shell.openExternal('http://localhost:3000');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('launcher:get-server-status', async () => {
  const ready = await waitForServer(3000, 2, 100);
  return {
    isRunning: Boolean(ready),
    url: 'http://localhost:3000',
  };
});

ipcMain.handle('launcher:get-network-info', () => {
  return getNetworkDetails();
});

ipcMain.on('launcher:open-external', (_event, url) => {
  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    shell.openExternal(url);
  }
});

ipcMain.on('launcher:copy-text', (_event, text) => {
  if (typeof text === 'string') {
    clipboard.writeText(text);
  }
});

// Cloudflare Tunnel Handlers
ipcMain.handle('launcher:start-tunnel', async () => {
  if (activeTunnel && activeTunnelUrl) {
    return { success: true, url: activeTunnelUrl, isExisting: true };
  }

  try {
    startEmbeddedServer();
    await waitForServer(3000, 20, 200);

    const { startTunnel } = await import('untun');
    activeTunnel = await startTunnel({
      port: 3000,
      acceptCloudflareNotice: true,
    });

    if (activeTunnel) {
      activeTunnelUrl = await activeTunnel.getURL();
      return { success: true, url: activeTunnelUrl };
    }
    throw new Error('لم يتم استرجاع الرابط من كلاود فلير');
  } catch (err) {
    console.error('[Cloudflare Tunnel] Start Error:', err);
    activeTunnel = null;
    activeTunnelUrl = null;
    return { success: false, error: err.message || 'فشل تشغيل نفق كلاود فلير' };
  }
});

ipcMain.handle('launcher:stop-tunnel', async () => {
  try {
    if (activeTunnel) {
      if (typeof activeTunnel.close === 'function') {
        await activeTunnel.close();
      }
      activeTunnel = null;
      activeTunnelUrl = null;
    }

    try {
      if (process.platform === 'win32') {
        exec('taskkill /F /IM cloudflared.exe /T', () => {});
      } else {
        exec('pkill -f cloudflared', () => {});
      }
    } catch (kErr) {}

    return { success: true };
  } catch (err) {
    activeTunnel = null;
    activeTunnelUrl = null;
    return { success: true };
  }
});

ipcMain.handle('launcher:get-tunnel-status', () => {
  return {
    isRunning: Boolean(activeTunnel && activeTunnelUrl),
    url: activeTunnelUrl,
  };
});

ipcMain.handle('launcher:get-version', () => {
  return app.getVersion() || '1.0.0';
});

/**
 * Robust, dual-mode update checker
 * 1. Checks direct GitHub API for latest release metadata & release notes
 * 2. Prepares electron-updater for automated binary delta download
 */
ipcMain.handle('launcher:check-updates', async () => {
  const currentVersion = app.getVersion() || '1.0.0';
  
  // 1. Direct GitHub Releases API Check
  const ghResult = await fetchLatestGitHubRelease();
  if (ghResult.success && ghResult.version) {
    const isNewer = compareSemVer(ghResult.version, currentVersion) > 0;
    
    // Also trigger electron-updater if packaged
    if (!isDev && autoUpdater) {
      try {
        autoUpdater.checkForUpdates().catch((e) => console.warn('[AutoUpdater] Notice:', e.message));
      } catch (e) {}
    }

    return {
      success: true,
      updateAvailable: isNewer,
      currentVersion,
      latestVersion: ghResult.version,
      releaseNotes: ghResult.releaseNotes,
      releaseUrl: ghResult.releaseUrl,
      downloadUrl: ghResult.downloadUrl,
      publishedAt: ghResult.publishedAt
    };
  }

  // 2. Fallback to electron-updater if GitHub API was rate-limited or failed
  if (!isDev && autoUpdater) {
    try {
      const result = await autoUpdater.checkForUpdates();
      if (result && result.updateInfo) {
        const latestVer = result.updateInfo.version;
        const isNewer = compareSemVer(latestVer, currentVersion) > 0;
        return {
          success: true,
          updateAvailable: isNewer,
          currentVersion,
          latestVersion: latestVer,
          releaseNotes: result.updateInfo.releaseNotes || '',
          releaseUrl: `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`,
          downloadUrl: `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`
        };
      }
    } catch (e) {
      console.warn('[AutoUpdater Fallback] Notice:', e.message);
    }
  }

  return {
    success: false,
    updateAvailable: false,
    currentVersion,
    message: ghResult.error || 'أنت على أحدث إصدار'
  };
});

/**
 * Trigger download of the update package
 */
ipcMain.handle('launcher:download-update', async () => {
  if (autoUpdater && !isDev) {
    try {
      await autoUpdater.downloadUpdate();
      return { success: true, message: 'جاري التحميل التلقائي...' };
    } catch (err) {
      console.warn('[Download Update] Notice:', err.message);
    }
  }
  // Fallback: open browser download URL directly
  const ghResult = await fetchLatestGitHubRelease();
  const targetUrl = (ghResult && ghResult.downloadUrl) || `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
  shell.openExternal(targetUrl);
  return { success: true, fallbackBrowser: true, url: targetUrl };
});

// AutoUpdater Event Listeners
if (autoUpdater) {
  autoUpdater.on('download-progress', (progressObj) => {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:update-status', {
        type: 'download-progress',
        percent: progressObj.percent,
        bytesPerSecond: progressObj.bytesPerSecond,
        total: progressObj.total,
        transferred: progressObj.transferred
      });
    }
  });

  autoUpdater.on('update-downloaded', (info) => {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:update-status', {
        type: 'update-downloaded',
        version: info?.version
      });
    }
    setTimeout(() => {
      autoUpdater.quitAndInstall();
    }, 3000);
  });

  autoUpdater.on('error', (err) => {
    if (launcherWindow && !launcherWindow.isDestroyed()) {
      launcherWindow.webContents.send('launcher:update-status', {
        type: 'error',
        message: err.message
      });
    }
  });
}
