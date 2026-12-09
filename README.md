# FrogCrochet 🐸🧶

> **⚠ Rama `escritura-libre`: archivada y desfasada (diciembre de 2026).**
> Prueba de la escritura libre: la ventana «Pegar patrón (texto)…» convierte un patrón copiado de internet,
> en español o en inglés, en piezas (`src/patron/texto.js`, `src/pantallas/PegarPatron.jsx`).
> Se probó como versión aparte, pero por ahora no se va a usar, así que no se publica ni se une a `main`.
> No recibe los cambios de `main` y se irá quedando atrás: si se retoma, hay que traerla al día desde `main` antes de seguir.

App web para diseñar y tejer amigurumis: desde el anillo mágico hasta el cierre, con vista previa en 3D, montaje de piezas y modo tejer.

Los patrones se guardan solo en el navegador de cada persona (sin cuentas ni servidor) y se comparten exportando un archivo o un PDF.

Requisitos de la app: [REQUISITOS.md](REQUISITOS.md).

## Desarrollo

Necesita Node.js 26 LTS.

```sh
npm ci          # instala las versiones exactas de package-lock.json
npm run dev     # servidor local en http://localhost:5173/FrogCrochet/
npm run build   # genera la web en dist/
```

`.npmrc` desactiva los scripts de instalación de los paquetes, fija versiones exactas y no instala versiones publicadas hace menos de 14 días.

## Publicación

Cada push a `main` publica la web en GitHub Pages: <https://gontrojon.github.io/FrogCrochet/>

## Licencia

[Apache 2.0](LICENSE). Copyright 2026 Jonatan Troyano.
