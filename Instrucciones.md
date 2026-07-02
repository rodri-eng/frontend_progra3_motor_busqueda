# Guía de Instalación del Frontend y Backend (Node.js)

Esta guía te ayudará a configurar y correr la interfaz gráfica (React) y el puente de conexión (Node.js) para que se conecten a tu motor de búsqueda en C++.

## 1. Requisitos Previos

1. **Instalar Node.js:** 
   Debes tener instalado Node.js en tu computadora. Puedes descargarlo e instalarlo desde [nodejs.org](https://nodejs.org/) (se recomienda la versión LTS).
2. **Base de datos (CSV):**
   Asegúrate de que el archivo `wiki_movie_plots_deduped.csv` se encuentre junto a tus archivos de código C++.

## 2. Estructura de Carpetas Obligatoria

El servidor de Node.js utiliza una ruta relativa para encontrar tu archivo `main_api.exe`. Para que esto funcione automáticamente, tus carpetas deben estar estructuradas exactamente de la siguiente manera dentro de una misma carpeta raíz:

```text
📁 Alguna_Carpeta_Principal/
│
├── 📁 Proyecto_programacion/
│   └── 📁 PROYECTO_PROGRAMACION3-main/
│       ├── main_api.cpp
│       ├── MotorBusqueda.h
│       ├── wiki_movie_plots_deduped.csv
│       └── main_api.exe   <-- (¡Debes compilar el C++ para que aparezca este archivo!)
│
└── 📁 MotorBusquedaWeb/   <-- (Este es el repositorio de Git con el Frontend)
    ├── 📁 backend/
    ├── 📁 src/
    └── package.json
```

## 3. Pasos para Arrancar el Proyecto

Cada vez que quieras probar la interfaz gráfica con tus cambios en C++, debes seguir este orden:

### Paso A: Compilar el C++
Abre tu consola de C++, navega a la carpeta `PROYECTO_PROGRAMACION3-main` y compila tu código generando el archivo `main_api.exe`. 
*(Si haces cambios en el C++, sólo necesitas recompilar este archivo, no hace falta reiniciar el frontend de React).*

### Paso B: Arrancar el Backend (Node.js)
El backend es el puente que conecta React con tu `main_api.exe`.
1. Abre una terminal y navega hasta la carpeta del backend:
   ```bash
   cd MotorBusquedaWeb/backend
   ```
2. **Sólo la primera vez**, instala las dependencias ejecutando:
   ```bash
   npm install
   ```
3. Inicia el servidor puente ejecutando:
   ```bash
   node server.js
   ```
4. **IMPORTANTE:** Espera en la terminal hasta que aparezca el mensaje: `El motor C++ está listo para recibir comandos.` (Puede tardar un par de segundos mientras el C++ carga los 80MB del CSV).

### Paso C: Arrancar el Frontend (React)
1. Abre **otra terminal nueva** (deja la del backend corriendo de fondo) y navega a la carpeta principal del frontend:
   ```bash
   cd MotorBusquedaWeb
   ```
2. **Sólo la primera vez**, instala las dependencias ejecutando:
   ```bash
   npm install
   ```
3. Inicia la interfaz gráfica ejecutando:
   ```bash
   npm run dev
   ```
4. La terminal te dará una URL (generalmente `http://localhost:5173`). Abre esa dirección en tu navegador web.

---
**Tip para el flujo de trabajo:** 
Si haces cambios en el código de C++ (`main_api.cpp` o `MotorBusqueda.h`), los pasos son:
1. Recompilar el C++ (`g++ ... -o main_api.exe`).
2. Ir a la terminal del **Backend** (Paso B), presionar `Ctrl + C` para detenerlo, y volver a correr `node server.js`.
3. El frontend de React (Paso C) no necesita ser reiniciado, se actualizará automáticamente.
