import {createHash, timingSafeEqual} from 'node:crypto';
import {store, keys, send} from './lib/lib.mjs';

const hash = v => createHash('sha256').update(String(v)).digest();
// ส่งได้เฉพาะบริการ push ของเบราว์เซอร์
const allowedHost = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)$/;

export default async req => {
  if (req.method !== 'POST') return new Response('Method not allowed', {status: 405});
  let b;
  try { b = await req.json(); } catch { return new Response('Bad request', {status: 400}); }
  const code = process.env.SYNC_CODE;
  if (!code) return new Response('SYNC_CODE is not set', {status: 503});
  if (!timingSafeEqual(hash(b.code), hash(code))) return new Response('Unauthorized', {status: 401});
  if (b.action === 'key') return Response.json({key: (await keys()).publicKey});

  let url;
  try { url = new URL(b.subscription.endpoint); } catch { return new Response('Bad request', {status: 400}); }
  if (url.protocol !== 'https:' || !allowedHost.test(url.hostname)) return new Response('Bad endpoint', {status: 400});
  const id = 'device/' + hash(url.href).toString('hex');

  if (b.action === 'save' && Array.isArray(b.tasks)) {
    const tasks = b.tasks.slice(0, 500).map(t => ({title: String(t.title).slice(0, 200), subject: String(t.subject || '').slice(0, 60), due: String(t.due), exam: !!t.exam}));
    await store().setJSON(id, {subscription: b.subscription, tasks});
  } else if (b.action === 'remove') await store().delete(id);
  else if (b.action === 'test') {
    try { await send(b.subscription, 'Stillary', 'ทดสอบแจ้งเตือนจากเซิร์ฟเวอร์ 🐧'); }
    catch { return new Response('Push failed', {status: 502}); }
  } else return new Response('Bad request', {status: 400});
  return Response.json({ok: true});
};
