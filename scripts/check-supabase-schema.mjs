import fs from 'fs';

const env = Object.fromEntries(
  fs
    .readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const i = line.indexOf('=');
      return [line.slice(0, i), line.slice(i + 1).replace(/^"|"$/g, '')];
    })
);

const base = env.NEXT_PUBLIC_SUPABASE_URL;

async function checkTable(name, key) {
  const res = await fetch(`${base}/rest/v1/${name}?select=id&limit=1`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });
  const body = res.ok ? 'ok' : (await res.text()).slice(0, 300);
  return { name, status: res.status, body };
}

const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const results = await Promise.all([
  checkTable('profiles', serviceKey),
  checkTable('time_entries', serviceKey),
  checkTable('invoices', serviceKey),
]);

for (const r of results) {
  console.log(`${r.name}: ${r.status} ${r.body}`);
}
