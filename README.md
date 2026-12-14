# Anotador de Cacho

Tablero anotador de **Cacho (Alalay / General)** hecho con **SolidJS 2.0 + Vite + Tailwind CSS v4**, optimizado para jugar desde el celular con amigos y listo como **PWA offline**.

## Características
- Tablero clásico en cruz (`#`) de 9 casillas + `1ª Grande` y `2ª Grande` (`50 pts` / `Dormida`).
- Jugadores ilimitados, edición de nombres y orden de turnos (`←` / `→`).
- Optimizado para móvil: modal tipo *bottom sheet*, selector rápido de jugadores en pestañas, **Auto-turno** y soporte para **Pantalla fija** (*Wake Lock*).
- **Resumen de partida y podio** automático al completar tableros o hacer Dormida, contador de victorias, historial de rondas y botón de **Revancha**.
- **Deshacer último movimiento** + vibración háptica en dispositivos compatibles.
- **Modo oscuro** con guardado automático y detección del sistema.
- **PWA instalable** con soporte offline (`manifest.webmanifest` + `sw.js`) y persistencia en `localStorage`.

## Desarrollo local

```bash
pnpm install
pnpm dev --host
```

## Despliegue en Cloudflare Pages

Conecta el repositorio en **Cloudflare Pages** con esta configuración:

- **Framework preset:** None (o Vite)
- **Build command:** `pnpm build`
- **Build output directory:** `dist/client`
- **Variable de entorno (opcional):** `NODE_VERSION = 22`

El proyecto incluye `public/_redirects` para manejar rutas SPA en Cloudflare Pages y todos los assets de la PWA en `public/`.
