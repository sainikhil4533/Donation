// Quick test for multimodal API
const http = require('http');

const tests = [
  { path: '/api/multimodal/health', method: 'GET' },
  { path: '/api/multimodal/categories', method: 'GET' },
  { path: '/api/multimodal/search', method: 'POST', body: { query: 'education children' } },
  { path: '/api/multimodal/category-search', method: 'POST', body: { category: 'education' } }
];

async function runTests() {
  console.log('🧪 Testing Multimodal Search API\n');
  
  for (const test of tests) {
    try {
      const result = await makeRequest(test);
      console.log(`✅ ${test.method} ${test.path}`);
      console.log(`   Status: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      if (result.results) {
        console.log(`   Results: ${result.results.length} campaigns found`);
      }
      if (result.categories) {
        console.log(`   Categories: ${result.categories.length} available`);
      }
      console.log();
    } catch (err) {
      console.log(`❌ ${test.method} ${test.path} - ERROR: ${err.message}\n`);
    }
  }
}

function makeRequest(test) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: test.path,
      method: test.method,
      headers: { 'Content-Type': 'application/json' }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ raw: data });
        }
      });
    });

    req.on('error', reject);
    
    if (test.body) {
      req.write(JSON.stringify(test.body));
    }
    req.end();
  });
}

runTests();
