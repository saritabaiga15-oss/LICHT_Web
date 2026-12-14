export default async function handler(req, res) {
  if (req.method === 'POST') {
    let params;
    if (req.body && typeof req.body === 'object') {
      params = req.body;
    } else if (typeof req.body === 'string') {
      params = Object.fromEntries(new URLSearchParams(req.body));
    } else {
      const raw = await new Promise((resolve) => {
        let data = '';
        req.on('data', (chunk) => {
          data += chunk.toString('utf8');
        });
        req.on('end', () => resolve(data));
      });
      params = Object.fromEntries(new URLSearchParams(raw));
    }

    const code = typeof params.code === 'string' ? params.code : '';
    const origin = typeof params.origin === 'string' ? params.origin : '';
    const location = `/kingschat/callback#code=${encodeURIComponent(code)}&origin=${encodeURIComponent(origin)}`;

    res.statusCode = 303;
    res.setHeader('Location', location);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  res.statusCode = 302;
  res.setHeader('Location', '/kingschat/callback');
  res.end();
}
