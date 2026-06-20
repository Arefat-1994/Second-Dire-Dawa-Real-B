const { Pool } = require('pg');
const supabase = require('./server/config/db');
require('dotenv').config();

async function checkConnections() {
  console.log('🔍 Checking Supabase & PostgreSQL Connections...');
  console.log('-------------------------------------------');

  // 1. Check Supabase JS API (HTTPS/Port 443)
  console.log('📡 Testing Supabase JS API (Port 443)...');
  try {
    const { data, error } = await supabase.from('users').select('count', { count: 'exact', head: true });
    if (error) {
       console.log('❌ Supabase API: Failed (' + error.message + ')');
    } else {
       console.log('✅ Supabase API: Connected Successfully!');
    }
  } catch (err) {
    console.log('❌ Supabase API: Critical Error (' + err.message + ')');
  }

  console.log('-------------------------------------------');

  const host = process.env.DB_HOST || 'argkbgpchzcrlivzmnpg.supabase.co';
  const password = process.env.DB_PASSWORD || 'arefat';

  // 2. Testing Direct Port 5432
  await testPort(host, 5432, password, 'Direct PostgreSQL');

  console.log('-------------------------------------------');

  // 3. Testing Transaction Pooler Port 6543 (More likely to work on restricted networks)
  await testPort(host, 6543, password, 'Transaction Pooler');

  console.log('-------------------------------------------');
  console.log('🏁 Connection Check Finished.');
}

async function testPort(host, port, password, label) {
  console.log(`🐘 Testing ${label} (Port ${port})...`);
  const pool = new Pool({
    host: host,
    user: 'postgres',
    password: password,
    database: 'postgres',
    port: port,
    connectionTimeoutMillis: 10000,
    ssl: { rejectUnauthorized: false }
  });

  try {
    const res = await pool.query('SELECT NOW() as now');
    console.log(`✅ ${label}: Connected Successfully!`);
  } catch (err) {
    console.log(`❌ ${label}: Failed (${err.message})`);
  } finally {
    await pool.end();
  }
}

checkConnections();
