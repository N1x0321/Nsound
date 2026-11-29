'use strict';
/* Nsound para macOS: ventana de escritorio con la misma interfaz que Android e iPhone.
   La interfaz se sirve desde 127.0.0.1 (YouTube exige un origen http(s) real para reproducir vídeos incrustados). */
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');
const { createNsoundServer } = require('./server');

// YouTube se comporta mejor con un navegador "normal": se quita la marca de Electron del identificador.
app.userAgentFallback = app.userAgentFallback.replace(/\s*Electron\/\S+/, '').replace(/\s*nsound-macos\/\S+/, '');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');   // la cola sigue sola entre canciones

if (!app.requestSingleInstanceLock()) app.quit();

let win = null, quitting = false, origin = '';
const local = createNsoundServer(path.join(__dirname, 'ui'));

function openExternal(url) {
  try { if (new URL(url).protocol === 'https:') shell.openExternal(url); } catch (e) { /* enlace roto: se ignora */ }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 380, minHeight: 520, backgroundColor: '#121214', title: 'Nsound',
    // sin throttling: la música no se corta cuando la ventana está oculta
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  win.loadURL(origin);
  win.webContents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(origin)) { e.preventDefault(); openExternal(url); } });
  // Cerrar la ventana la oculta y la música sigue sonando. «Salir» (Cmd+Q) la cierra de verdad.
  win.on('close', (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; });
}

app.on('before-quit', () => { quitting = true; });
app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
app.on('activate', () => { if (win) win.show(); else if (origin) createWindow(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

app.whenReady().then(async () => {
  origin = await local.start();
  app.setName('Nsound');
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' },
  ]));
  createWindow();
}).catch((e) => { console.error('No se pudo arrancar Nsound:', e); app.quit(); });
