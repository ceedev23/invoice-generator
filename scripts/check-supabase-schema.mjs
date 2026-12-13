import fs from 'fs';

if (fs.existsSync('.env.local')) process.loadEnvFile('.env.local');
const env = process.env;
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
if (!base || !serviceKey) throw Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to run the schema check.');
const results = await Promise.all([
  checkTable('profiles', serviceKey),
  checkTable('time_entries', serviceKey),
  checkTable('invoices', serviceKey),
]);

for (const r of results) {
  console.log(`${r.name}: ${r.status} ${r.body}`);
}

if (results.some(r => r.status !== 200)) process.exitCode = 1;
