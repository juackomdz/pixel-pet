# PixelPet 🐕

Una mascota pixel art para el escritorio de Windows. Firulais, un golden retriever, camina por
encima de tus ventanas, se sienta, duerme por inactividad y reacciona cuando lo acaricias.

Hecho con **Electron + Vue 3 + TypeScript**, sin imágenes externas: el perro se dibuja píxel a píxel
en un canvas de 32×32 y se escala con `image-rendering: pixelated`.

## Funciones

- Perro pixel art animado: quieto, caminar, sentado, dormir, feliz, arrastre y caída.
- Comportamientos autónomos: pasea, se sienta, se duerme por inactividad y puede seguir el cursor.
- Arrastrar y soltar con gravedad y rebote.
- Clic para acariciarlo (corazones), doble clic para abrir los ajustes, clic derecho para el menú.
- Personalización completa:
  - Nombre y tamaño (×2 a ×6).
  - Cinco paletas de pelaje: dorado, gris ártico, negro y fuego, moteado y blanco.
  - Colores personalizados para pelaje, sombras, hocico, manchas, ojos, nariz y lengua.
  - Accesorios: collar, pañuelo, moño, gorra, copa, corona y lentes.
  - Velocidad, actividad, seguimiento del cursor y descanso automático.
- Ventana transparente, sin marco, siempre visible y con clic a través fuera del perro.
- Bandeja del sistema con mostrar/ocultar, pausa, ajustes y salida.
- Inicio automático con Windows (solo en la versión empaquetada).
- Persistencia de ajustes y posición en `%APPDATA%\PixelPet\pixelpet.json`.
- Soporte multi-monitor y escalado DPI.

## Requisitos

- Windows 10 u 11.
- Node.js 20 o superior (probado con Node 20/22).

## Desarrollo

```bash
npm install
npm run dev
```

Esto abre la mascota en el escritorio. Para abrir los ajustes: doble clic en Firulais, clic derecho →
**Ajustes…**, o el icono de la bandeja.

## Scripts

| Script | Descripción |
| --- | --- |
| `npm run dev` | Ejecuta la app en modo desarrollo con recarga en caliente. |
| `npm run typecheck` | Comprueba tipos del proceso principal, preload y renderer. |
| `npm test` | Ejecuta las pruebas de normalización de ajustes. |
| `npm run build` | Typecheck + build de producción en `out/`. |
| `npm run build:win` | Genera el icono y crea el instalador NSIS + portable en `dist/`. |
| `npm run icon` | Regenera `build/icon.png`. |

## Estructura

```
src/
  main/              Proceso principal de Electron
    index.ts         Arranque, ciclo de vida y cableado
    brain.ts         Comportamientos y movimiento de la mascota
    pet-window.ts    Ventana transparente, clic a través y posición
    settings-window.ts
    tray.ts          Bandeja del sistema
    store.ts         Persistencia JSON
    autostart.ts     Inicio automático con Windows (incluye portable)
    icon.ts          Generador de icono PNG (perro pixel art)
    ipc.ts           Canales IPC
  preload/           API segura expuesta al renderer
  renderer/
    pet/             Ventana de la mascota
    settings/        Ventana de ajustes
    shared/          Canvas del perro y componentes compartidos
  shared/            Tipos, presets, defaults y lógica de ajustes
scripts/             Generador del icono para el instalador
```

## Cómo funciona el movimiento

El **proceso principal** es dueño del cerebro de la mascota y de la posición de la ventana. Se
actualiza a ~60 Hz con `setInterval` y mueve la ventana con `setPosition`. Así el perro sigue
caminando aunque la ventana no tenga el foco. El renderer solo dibuja la animación que le indica el
proceso principal.

La ventana mide exactamente el sprite más un pequeño margen para la burbuja. Cada 50 ms el proceso
principal consulta la posición del cursor y activa o desactiva `setIgnoreMouseEvents` según si está
sobre el perro, de modo que el resto del escritorio sigue siendo clickeable.

## Solución de problemas

### electron-builder no puede extraer winCodeSign

En Windows, si `npm run build:win` falla con `Cannot create symbolic link` al extraer
`winCodeSign-2.6.0`, activa el **Modo para desarrolladores** de Windows o ejecuta la terminal como
administrador. Como alternativa, extrae el archivo `winCodeSign-2.6.0.7z` y deja su contenido en
`%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0`; el paquete solo necesita
`rcedit-x64.exe` y las herramientas de Windows.

## Limitaciones conocidas

- El inicio automático con Windows solo se aplica en la versión empaquetada (`app.isPackaged`).
- Sin firma de código, Windows SmartScreen puede mostrar una advertencia al instalar.
- La app está pensada para Windows; en macOS/Linux algunas funciones (transparencia, clic a través,
  autostart) pueden comportarse distinto.

## Licencia

MIT.
