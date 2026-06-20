require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function testConfig() {
  console.log('Testing Supabase Connection...');
  console.log('URL:', process.env.SUPABASE_URL);
  
  try {
    const { data, error } = await supabase.storage.listBuckets();
    if (error) {
      console.error('❌ Supabase error:', error.message);
    } else {
      console.log('✅ Connected! Buckets:', data.map(b => b.id));
    }
  } catch (err) {
    console.error('❌ Exception:', err.message);
  }
}

testConfig();
