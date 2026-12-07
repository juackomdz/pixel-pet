import { app } from 'electron'

/**
 * En la versión portable, process.execPath apunta a la carpeta temporal donde
 * electron-builder extrae la app. El lanzador expone la ruta real del .exe en
 * PORTABLE_EXECUTABLE_FILE, que es la que debe registrarse al iniciar sesión.
 */
function autostartPath(): string {
  return process.env['PORTABLE_EXECUTABLE_FILE'] ?? process.execPath
}

export function isLoginItemEnabled(): boolean {
  if (!app.isPackaged) return false
  return app.getLoginItemSettings({ path: autostartPath(), args: [] }).openAtLogin
}

export function setLoginItemEnabled(enabled: boolean): void {
  if (!app.isPackaged) return
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: autostartPath(),
    args: []
  })
}
