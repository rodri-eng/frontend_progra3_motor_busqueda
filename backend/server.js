const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');

const app = express();
app.use(cors());

const exePath = path.join(__dirname, '../../Proyecto_programacion/PROYECTO_PROGRAMACION3-main/main_api.exe');
const cwdPath = path.join(__dirname, '../../Proyecto_programacion/PROYECTO_PROGRAMACION3-main');

console.log('Iniciando proceso C++ en:', exePath);

const cppProcess = spawn(exePath, [], { cwd: cwdPath });
let isReady = false;

// Queue of pending requests
const requestQueue = [];
let currentRequest = null;

// Acumulador de datos stdout (puede venir fragmentado)
let stdoutData = '';

cppProcess.stdout.on('data', (data) => {
    const text = data.toString();
    
    if (!isReady) {
        if (text.includes('READY')) {
            isReady = true;
            console.log('El motor C++ está listo para recibir comandos.');
        }
        return;
    }

    stdoutData += text;
    
    // Si encontramos el salto de linea, significa que el JSON está completo
    if (stdoutData.endsWith('\n')) {
        if (currentRequest) {
            try {
                // Parse to check validity, though we could just send raw text
                JSON.parse(stdoutData);
                currentRequest.res.json(JSON.parse(stdoutData));
            } catch(e) {
                console.error("Error parseando JSON del C++:", e, "Data:", stdoutData);
                currentRequest.res.status(500).json({error: "Invalid JSON from engine"});
            }
            
            stdoutData = ''; // Reset
            currentRequest = null;
            processNextRequest();
        } else {
            // Stray output
            console.log("C++ Engine:", stdoutData);
            stdoutData = '';
        }
    }
});

cppProcess.stderr.on('data', (data) => {
    console.error(`C++ STDERR: ${data}`);
});

cppProcess.on('close', (code) => {
    console.log(`El proceso C++ terminó con código ${code}`);
    isReady = false;
});

function processNextRequest() {
    if (currentRequest || requestQueue.length === 0 || !isReady) return;
    
    currentRequest = requestQueue.shift();
    const cmd = currentRequest.isTagSearch 
                ? `SEARCH_TAG ${currentRequest.offset} ${currentRequest.limit} ${currentRequest.query}\n`
                : `SEARCH_TEXT ${currentRequest.offset} ${currentRequest.limit} ${currentRequest.query}\n`;
                
    console.log(`Ejecutando: ${cmd.trim()}`);
    cppProcess.stdin.write(cmd);
}

app.get('/api/search', (req, res) => {
    if (!isReady) {
        return res.status(503).json({ error: 'El motor de búsqueda aún está cargando la base de datos (80MB). Por favor espera.' });
    }

    const query = req.query.q || '';
    if (!query) {
        return res.json({ totalCoincidencias: 0, peliculas: [] });
    }

    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 5;

    // Identificar si la búsqueda parece ser de tag basándonos en si el usuario seleccionó un filtro 
    // Por ahora, asumiremos TEXT a menos que mande type=tag
    const isTagSearch = req.query.type === 'tag';

    requestQueue.push({ query, offset, limit, isTagSearch, res });
    processNextRequest();
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Backend escuchando en http://localhost:${PORT}`);
});
