/* ============================================
   CANVA PRO - Backend Proxy Server
   Integração com SyncPayments API
   ============================================ */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

// ============ CONFIGURAÇÃO ============
const CONFIG = {
    port: 3001,
    syncApi: {
        baseUrl: 'https://api.syncpayments.com.br',
        clientId: '972e499a-7529-4b01-a7d9-9bd92e96d223',
        clientSecret: '1cceee66-5407-45f0-a114-c63dfe3dfad1'
    }
};

// Cache do token
let cachedToken = null;
let tokenExpiresAt = null;

// ============ SECURITY CONFIG ============
const BLOCKED_IPS = [
    // ex: '192.168.1.15',
];

function getClientIp(req) {
    return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
}

// ============ HELPERS ============
function makeRequest(method, urlStr, headers, body) {
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(urlStr);
        const options = {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port || 443,
            path: parsedUrl.pathname + parsedUrl.search,
            method: method,
            headers: headers
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });

        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

// Obter token de autenticação (com cache)
async function getAuthToken() {
    // Verificar cache
    if (cachedToken && tokenExpiresAt && new Date() < new Date(tokenExpiresAt)) {
        return cachedToken;
    }

    console.log('[AUTH] Obtendo novo token...');
    const response = await makeRequest(
        'POST',
        `${CONFIG.syncApi.baseUrl}/api/partner/v1/auth-token`,
        { 'Content-Type': 'application/json' },
        {
            client_id: CONFIG.syncApi.clientId,
            client_secret: CONFIG.syncApi.clientSecret
        }
    );

    if (response.status === 200 && response.data.access_token) {
        cachedToken = response.data.access_token;
        tokenExpiresAt = response.data.expires_at;
        console.log(`[AUTH] Token obtido! Expira em: ${response.data.expires_at}`);
        return cachedToken;
    }

    throw new Error(`Falha ao obter token: ${JSON.stringify(response.data)}`);
}

// ============ MIME TYPES ============
const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2'
};

// ============ SERVIDOR HTTP ============
const server = http.createServer(async (req, res) => {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    const clientIp = getClientIp(req);

    // ============ IP BLOCKER ============
    if (BLOCKED_IPS.includes(clientIp)) {
        console.log(`[SECURITY] Acesso bloqueado pelo IP: ${clientIp}`);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end('<h1>500 Internal Server Error</h1>');
        return;
    }

    // ============ API ROUTES ============

    // POST /api/pix - Gerar PIX
    if (parsedUrl.pathname === '/api/pix' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', async () => {
            try {
                const data = JSON.parse(body);
                console.log('[PIX] Gerando cobrança Canva:', data);

                // Obter token
                const token = await getAuthToken();

                // Fazer requisição de cash-in
                const response = await makeRequest(
                    'POST',
                    `${CONFIG.syncApi.baseUrl}/api/partner/v1/cash-in`,
                    {
                        'Accept': 'application/json',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    {
                        amount: data.amount,
                        description: `Canva Pro 30 dias`,
                        client: {
                            name: data.name,
                            cpf: data.cpf || '12345678909',
                            email: data.email,
                            phone: data.phone
                        }
                    }
                );

                console.log('[PIX] Resposta API:', response.status, response.data);

                res.writeHead(response.status, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(response.data));
            } catch (error) {
                console.error('[PIX] Erro Crítico:', error.message);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    error: 'Erro interno ao processar PIX',
                    details: error.message,
                    timestamp: new Date().toISOString()
                }));
            }
        });
        return;
    }

    // GET /api/transaction/:id - Verificar status
    if (parsedUrl.pathname.startsWith('/api/transaction/') && req.method === 'GET') {
        try {
            const transactionId = parsedUrl.pathname.split('/api/transaction/')[1];
            console.log('[TRANSACTION] Consultando:', transactionId);

            const token = await getAuthToken();

            const response = await makeRequest(
                'GET',
                `${CONFIG.syncApi.baseUrl}/api/partner/v1/transaction/${transactionId}`,
                {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            );

            console.log('[TRANSACTION] Status:', response.data);

            res.writeHead(response.status, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(response.data));
        } catch (error) {
            console.error('[TRANSACTION] Erro:', error.message);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
        }
        return;
    }

    // ============ STATIC FILES ============
    let filePath = parsedUrl.pathname;
    if (filePath === '/') filePath = '/index.html';

    const fullPath = path.join(__dirname, filePath);
    const ext = path.extname(fullPath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    try {
        const content = fs.readFileSync(fullPath);
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
    } catch (e) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
    }
});

server.listen(CONFIG.port, () => {
    console.log(`\n╔══════════════════════════════════════════╗`);
    console.log(`║   🟢 Servidor Canva Pro Rodando          ║`);
    console.log(`║   📍 http://localhost:${CONFIG.port}              ║`);
    console.log(`║   💳 API SyncPayments integrada          ║`);
    console.log(`╚══════════════════════════════════════════╝\n`);
});
