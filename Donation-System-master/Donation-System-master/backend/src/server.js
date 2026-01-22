require('dotenv').config();
const app = require('./app');
const { initializeDatabase, isUsingInMemory } = require('./config/database');

const PORT = process.env.PORT || 5000;

console.log('');
console.log('━'.repeat(60));
console.log('🚀 AI-Powered Donation Platform with Vector Database');
console.log('━'.repeat(60));
console.log('');

async function startServer() {
  // Initialize database (auto-switches between Qdrant and in-memory)
  await initializeDatabase();
  
  const dbMode = isUsingInMemory() ? 'In-Memory (Demo Mode)' : 'Qdrant Vector Database';
  
  app.listen(PORT, () => {
    console.log('');
    console.log('━'.repeat(60));
    console.log(`✅ Server running at: http://localhost:${PORT}`);
    console.log(`📊 Database: ${dbMode}`);
    console.log('━'.repeat(60));
    console.log('');
    console.log('📌 Test Credentials:');
    console.log('   Admin:  admin@demo.com / admin123');
    console.log('   Donor:  donor@demo.com / donor123');
    console.log('   Helper: helper@demo.com / helper123');
    console.log('   Org:    org@demo.com / org123');
    console.log('');
    console.log('📌 API Endpoints:');
    console.log(`   GET  /health                    - Server health`);
    console.log(`   POST /api/auth/login            - Login`);
    console.log(`   POST /api/auth/register         - Register`);
    console.log(`   GET  /api/campaigns             - List campaigns`);
    console.log(`   POST /api/vector/search         - Semantic search`);
    console.log('');
  });
}

startServer().catch((error) => {
  console.error('');
  console.error('━'.repeat(60));
  console.error('❌ Failed to start server:', error.message);
  console.error('━'.repeat(60));
  console.error('');
  process.exit(1);
});
