/**
 * server.js — Servidor del Torneo de Oratoria de Chamberí
 * =========================================================
 * Servidor HTTP minimalista escrito en Node.js puro (sin npm, sin dependencias).
 * Hace dos cosas:
 *   1. Sirve los ficheros estáticos del proyecto (HTML, CSS, JS, CSV, imágenes).
 *   2. Expone dos endpoints de API para leer y escribir los datos del torneo:
 *        GET  /api/datos  → devuelve datos.json como JSON
 *        POST /api/datos  → recibe JSON y lo guarda en datos.json
 *
 * Para arrancarlo: ejecuta "iniciar.bat" o en la terminal:
 *   node server.js
 * Luego abre el navegador en: http://localhost:3000
 */

'use strict';

const http = require('http');   // servidor HTTP nativo de Node
const fs   = require('fs');     // leer y escribir ficheros
const path = require('path');   // construir rutas de forma segura

// ── Configuración ───────────────────────────────────────────────────────────
const PORT      = 3000;
// Ruta absoluta al fichero JSON que hace de "base de datos"
const DATA_FILE = path.join(__dirname, 'datos.json');
// Carpeta raíz desde la que servir los ficheros estáticos
const ROOT      = __dirname;

// ── Tipos MIME ───────────────────────────────────────────────────────────────
// El navegador necesita saber el tipo de cada fichero para procesarlo bien.
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css':  'text/css; charset=utf-8',
    '.js':   'text/javascript; charset=utf-8',
    '.json': 'application/json',
    '.csv':  'text/csv; charset=utf-8',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg':  'image/svg+xml',
    '.ico':  'image/x-icon',
};

// ── Utilidad: leer el cuerpo completo de una petición POST ──────────────────
// Las peticiones POST llegan en trozos (chunks); esta función los junta todos.
function leerCuerpo(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data',  chunk => body += chunk.toString());
        req.on('end',   ()    => resolve(body));
        req.on('error', err   => reject(err));
    });
}

// ── Manejador principal de peticiones ───────────────────────────────────────
const server = http.createServer(async (req, res) => {

    // Cabeceras CORS: permiten que el navegador llame a la API aunque el origen
    // no sea exactamente el mismo (útil en desarrollo).
    res.setHeader('Access-Control-Allow-Origin',  '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Los navegadores modernos envían una petición OPTIONS ("preflight") antes de
    // cada POST con cabeceras personalizadas. Respondemos con 204 (sin contenido).
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    const url = req.url.split('?')[0]; // ignorar query string

    // ── GET /api/datos ───────────────────────────────────────────────────────
    // Devuelve el contenido de datos.json. Si el fichero no existe todavía,
    // devuelve un objeto vacío con las dos claves esperadas.
    if (req.method === 'GET' && url === '/api/datos') {
        try {
            const contenido = fs.existsSync(DATA_FILE)
                ? fs.readFileSync(DATA_FILE, 'utf8')
                : JSON.stringify({ equipos: [], puntuaciones: [] }, null, 2);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(contenido);
        } catch (err) {
            console.error('[API] Error leyendo datos.json:', err);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Error interno al leer los datos.' }));
        }
        return;
    }

    // ── POST /api/datos ──────────────────────────────────────────────────────
    // Recibe un JSON con { equipos, puntuaciones } y lo guarda en datos.json.
    if (req.method === 'POST' && url === '/api/datos') {
        try {
            const body = await leerCuerpo(req);
            // Validamos que sea JSON válido antes de escribirlo a disco
            JSON.parse(body);
            // Guardamos con formato legible (sangría de 2 espacios) por si alguien
            // necesita abrir datos.json en un editor de texto
            const formateado = JSON.stringify(JSON.parse(body), null, 2);
            fs.writeFileSync(DATA_FILE, formateado, 'utf8');
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true }));
        } catch (err) {
            console.error('[API] Error guardando datos.json:', err);
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'JSON inválido o error al escribir.' }));
        }
        return;
    }

    // ── Ficheros estáticos ───────────────────────────────────────────────────
    // Todo lo que no sea /api/... se sirve como fichero estático.
    // "/" se redirige a "/index.html".
    const ficheroRelativo = url === '/' ? '/index.html' : url;
    const rutaAbsoluta    = path.join(ROOT, ficheroRelativo);

    // Comprobación de seguridad: que la ruta no salga fuera del directorio raíz
    // (previene ataques de path traversal como "/../../../etc/passwd")
    if (!rutaAbsoluta.startsWith(ROOT)) {
        res.writeHead(403);
        res.end('Acceso denegado');
        return;
    }

    if (fs.existsSync(rutaAbsoluta) && fs.statSync(rutaAbsoluta).isFile()) {
        const ext      = path.extname(rutaAbsoluta).toLowerCase();
        const mimeType = MIME[ext] || 'application/octet-stream';
        const contenido = fs.readFileSync(rutaAbsoluta);
        res.writeHead(200, { 'Content-Type': mimeType });
        res.end(contenido);
    } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`No encontrado: ${ficheroRelativo}`);
    }
});

// ── Arrancar el servidor ─────────────────────────────────────────────────────
server.listen(PORT, () => {
    console.log('');
    console.log('  ✓ Servidor del Torneo de Oratoria arrancado');
    console.log(`  → Abre en el navegador: http://localhost:${PORT}`);
    console.log(`  → Datos guardados en:   ${DATA_FILE}`);
    console.log('  → Para parar el servidor: Ctrl + C');
    console.log('');
});
