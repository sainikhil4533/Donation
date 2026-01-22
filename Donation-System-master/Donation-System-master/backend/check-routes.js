// Quick route check
const http = require('http');

const routes = [
  { path: '/health', method: 'GET', name: 'Health Check' },
  { path: '/api/vector/health', method: 'GET', name: 'Vector/Qdrant' },
  { path: '/api/multimodal/health', method: 'GET', name: 'Multimodal Search' },
  { path: '/api/chatbot/suggestions', method: 'GET', name: 'Chatbot' },
  { path: '/api/campaigns', method: 'GET', name: 'Campaigns' },
];

async function check() {
  console.log('🔍 Backend Routes Status\n');
  for (const r of routes) {
    try {
      const res = await req(r.path);
      const ok = res.status === 'OK' || res.success || Array.isArray(res) || res.campaigns;
      console.log(`${ok ? '✅' : '⚠️'} ${r.name.padEnd(20)} ${r.path}`);
    } catch (e) {
      console.log(`❌ ${r.name.padEnd(20)} ${r.path} - ${e.message}`);
    }
  }
}

function req(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:5000${path}`, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve({ raw: d }); } });
    }).on('error', reject);
  });
}

check();
