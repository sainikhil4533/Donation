/**
 * API Test Script - Test all backend routes
 */

const http = require('http');

async function testEndpoint(method, path, body = null) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, data: data.substring(0, 200) });
        }
      });
    });
    
    req.on('error', (e) => resolve({ status: 'ERROR', data: e.message }));
    req.setTimeout(5000, () => {
      req.destroy();
      resolve({ status: 'TIMEOUT', data: 'Request timed out' });
    });
    
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('━'.repeat(50));
  console.log('🧪 TESTING API ENDPOINTS');
  console.log('━'.repeat(50));
  console.log('');
  
  const results = [];
  
  // Test 1: Health
  console.log('1. Testing GET /health...');
  let r = await testEndpoint('GET', '/health');
  results.push({ name: 'Health Check', pass: r.status === 200 });
  console.log('   Status:', r.status, r.status === 200 ? '✅' : '❌');
  
  // Test 2: Login with valid credentials
  console.log('2. Testing POST /api/auth/login (admin@demo.com)...');
  r = await testEndpoint('POST', '/api/auth/login', {email: 'admin@demo.com', password: 'admin123'});
  results.push({ name: 'Login (Admin)', pass: r.status === 200 });
  console.log('   Status:', r.status, r.status === 200 ? '✅' : '❌');
  if (r.status !== 200) console.log('   Response:', JSON.stringify(r.data).substring(0, 100));
  
  // Test 3: Login with donor
  console.log('3. Testing POST /api/auth/login (donor@demo.com)...');
  r = await testEndpoint('POST', '/api/auth/login', {email: 'donor@demo.com', password: 'donor123'});
  results.push({ name: 'Login (Donor)', pass: r.status === 200 });
  console.log('   Status:', r.status, r.status === 200 ? '✅' : '❌');
  
  // Test 4: Get Campaigns
  console.log('4. Testing GET /api/campaigns...');
  r = await testEndpoint('GET', '/api/campaigns');
  results.push({ name: 'Get Campaigns', pass: r.status === 200 });
  console.log('   Status:', r.status, r.status === 200 ? '✅' : '❌');
  if (r.status === 200 && r.data.campaigns) {
    console.log('   Campaigns found:', r.data.campaigns.length);
  }
  
  // Test 5: Vector Search
  console.log('5. Testing POST /api/vector/search...');
  r = await testEndpoint('POST', '/api/vector/search', {query: 'education children help'});
  results.push({ name: 'Vector Search', pass: r.status === 200 });
  console.log('   Status:', r.status, r.status === 200 ? '✅' : '❌');
  if (r.status === 200 && r.data.campaigns) {
    console.log('   Results found:', r.data.campaigns.length);
  }
  
  // Test 6: Vector Health
  console.log('6. Testing GET /api/vector/health...');
  r = await testEndpoint('GET', '/api/vector/health');
  results.push({ name: 'Vector Health', pass: r.status === 200 });
  console.log('   Status:', r.status, r.status === 200 ? '✅' : '❌');
  
  // Summary
  console.log('');
  console.log('━'.repeat(50));
  console.log('📊 TEST RESULTS SUMMARY');
  console.log('━'.repeat(50));
  
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  
  results.forEach(r => {
    console.log(`   ${r.pass ? '✅' : '❌'} ${r.name}`);
  });
  
  console.log('');
  console.log(`   Passed: ${passed}/${results.length}`);
  console.log(`   Failed: ${failed}/${results.length}`);
  console.log('━'.repeat(50));
  
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
