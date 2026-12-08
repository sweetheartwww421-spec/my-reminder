import webpush from 'web-push';
import {getStore} from '@netlify/blobs';

export const store = () => getStore({name: 'stillary', consistency: 'strong'});

export async function keys() {
  const s = store();
  let k = await s.get('vapid', {type: 'json'});
  if (!k) {
    await s.setJSON('vapid', webpush.generateVAPIDKeys(), {onlyIfNew: true});
    k = await s.get('vapid', {type: 'json'});
  }
  return k;
}

export async function send(subscription, title, body) {
  const k = await keys();
  webpush.setVapidDetails(process.env.URL || 'https://example.netlify.app', k.publicKey, k.privateKey);
  await webpush.sendNotification(subscription, JSON.stringify({title, body}), {TTL: 6 * 3600});
}

const bangkokDate = offset => new Date(Date.now() + 7 * 3600e3 + offset * 864e5).toISOString().slice(0, 10);

export function message(tasks, when) {
  const today = bangkokDate(0), tomorrow = bangkokDate(1);
  const list = tasks.filter(t => when === 'morning' ? t.due === today || (!t.exam && t.due < today) : t.due === tomorrow);
  if (!list.length) return null;
  const lines = list.slice(0, 5).map(t => `${t.exam ? '✏️ สอบ' : '📌'} ${t.title}${t.subject ? ' (' + t.subject + ')' : ''}${t.due < today ? ' – เลยกำหนด' : ''}`);
  if (list.length > 5) lines.push(`และอีก ${list.length - 5} รายการ`);
  return {title: when === 'morning' ? `☀️ วันนี้มี ${list.length} รายการ` : `🌙 พรุ่งนี้มี ${list.length} รายการ`, body: lines.join('\n')};
}

export async function remind(when) {
  const s = store(), {blobs} = await s.list({prefix: 'device/'});
  for (const {key} of blobs) {
    const d = await s.get(key, {type: 'json'});
    const m = d && message(d.tasks, when);
    if (!m) continue;
    try { await send(d.subscription, m.title, m.body); }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await s.delete(key);
      else console.error('send failed', e.statusCode || e.message);
    }
  }
}
