# Siempre en el corazón

Memorial familiar responsive creado con React y Vite. Permite editar los datos de la persona recordada y agregar fotografías y videos cortos desde el navegador.

## Desarrollo local

```bash
npm install
npm run dev
```

Para generar y probar la versión de producción:

```bash
npm run build
npm run preview
```

## Publicar en GitHub Pages

El workflow de GitHub Actions en la raíz del repositorio compila y publica el sitio al hacer push a `main`. En la configuración del repositorio, selecciona **Settings → Pages → Build and deployment → GitHub Actions**.

## Almacenamiento y privacidad

Los datos del memorial se guardan en el almacenamiento local del navegador y las fotos y videos en IndexedDB, en el dispositivo donde se agregan. No se cargan a un servidor ni se sincronizan con otros dispositivos. Conviene conservar copias de seguridad de los archivos originales. La publicación del sitio en Pages no publica los recuerdos almacenados localmente.
