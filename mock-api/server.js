const http = require('http');
const fs = require('fs/promises');
const path = require('path');

const port = process.env.PORT ? Number(process.env.PORT) : 3001;
const dataPath = path.join(__dirname, '..', 'public', 'data', 'work-orders.json');

const readJson = async () => {
  const raw = await fs.readFile(dataPath, 'utf-8');
  return JSON.parse(raw);
};

const writeJson = async (payload) => {
  const formatted = JSON.stringify(payload, null, 2);
  await fs.writeFile(dataPath, formatted, 'utf-8');
};

const send = (res, status, payload) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url !== '/api/work-orders') {
    send(res, 404, { error: 'Not found' });
    return;
  }

  if (req.method === 'GET') {
    try {
      const payload = await readJson();
      send(res, 200, payload);
    } catch (error) {
      send(res, 500, { error: 'Failed to read data.' });
    }
    return;
  }

  if (req.method === 'PUT') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        if (!payload.workCenters || !payload.workOrders) {
          send(res, 400, { error: 'Invalid payload.' });
          return;
        }
        await writeJson(payload);
        send(res, 200, payload);
      } catch (error) {
        send(res, 400, { error: 'Invalid JSON payload.' });
      }
    });
    return;
  }

  send(res, 405, { error: 'Method not allowed' });
});

server.listen(port, () => {
  console.log(`Mock API listening on http://localhost:${port}`);
});
