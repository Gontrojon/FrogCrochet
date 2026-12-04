# FrogCrochet 🐸🧶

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
