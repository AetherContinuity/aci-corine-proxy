// Käyttökäytäntö: ajetaan wranglerin koekäännöstä vastaan (JSON-tuonnit), ks. README.
// npx wrangler deploy --dry-run --outdir /tmp/corine-build && node test/kaytanto.test.mjs /tmp/corine-build/index.js
const mod = await import(process.argv[2] || '/tmp/corine-build/index.js');
const worker = mod.default;
let ylavirta = 0;
globalThis.fetch = async () => { ylavirta++; return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }); };
const env = {};
const req = (p, h = {}, m = 'GET') => worker.fetch(new Request('https://p' + p, { method: m, headers: h }), env);
const ok = (c, v) => { if (!c) throw new Error(v); };
let r = await req('/status'); ok(r.status === 200, 'status ilman Originia');
ok(r.headers.get('Access-Control-Allow-Origin') === null, 'ei tähteä');
ok(r.headers.get('Cache-Control') === null, 'status ei välimuistiin');
const n = ylavirta; r = await req('/fragmentation', { Origin: 'https://evil.example' });
ok(r.status === 403 && ylavirta === n, 'vieras Origin 403 ennen ylävirtaa');
r = await req('/status', { Origin: 'https://aethercontinuity.org' });
ok(r.headers.get('Access-Control-Allow-Origin') === 'https://aethercontinuity.org', 'CORS-kaiku');
r = await req('/status', {}, 'POST'); ok(r.status === 405, 'POST 405');
const h = await (await req('/health')).json(); ok(h.rajoitin === false && h.valimuisti_s === 21600 && h.avaimet === false, '/health');
r = await worker.fetch(new Request('https://p/ndvi'), { READ_LIMIT: { limit: async () => ({ success: false }) } });
ok(r.status === 429 && r.headers.get('Retry-After') === '60', 'IP-raja');
r = await req('/eiole'); ok(r.status === 404 && r.headers.get('Cache-Control') === null, '404 ei välimuistiin');
console.log('kaytanto.test ok');
