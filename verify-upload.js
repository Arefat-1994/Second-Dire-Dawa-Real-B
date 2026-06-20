const supabase = require('./server/config/db');
const { uploadBase64ToStorage } = require('./server/utils/storage');

async function verify() {
  console.log('--- Supabase Storage Verification ---');
  
  try {
    // 1. Check if buckets exist
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    if (bucketsError) throw bucketsError;
    
    const requiredBuckets = ['property-images', 'property-documents', 'profiles'];
    const bucketIds = buckets.map(b => b.id);
    
    console.log('Buckets found:', bucketIds.join(', '));
    
    for (const b of requiredBuckets) {
      if (bucketIds.includes(b)) {
        console.log(`✅ Bucket ${b} exists.`);
      } else {
        console.log(`❌ Bucket ${b} is missing!`);
      }
    }

    // 2. Test a small upload to property-images
    console.log('\n--- Testing base64 upload ---');
    const testBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const publicUrl = await uploadBase64ToStorage('property-images', 'test-folder', testBase64);
    
    if (publicUrl && publicUrl.startsWith('http')) {
      console.log('✅ Base64 upload test successful!');
      console.log('Public URL:', publicUrl);
    } else {
      console.log('❌ Base64 upload test failed. Received:', publicUrl);
    }

  } catch (error) {
    console.error('❌ Verification failed:', error.message);
  }
}

verify();
