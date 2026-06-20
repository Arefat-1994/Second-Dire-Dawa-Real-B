const supabase = require('../config/db');

/**
 * Uploads a base64 string to a Supabase Storage bucket.
 * 
 * @param {string} bucketName - The name of the Supabase Storage bucket.
 * @param {string} folderPath - The folder path (e.g., 'properties/123').
 * @param {string} base64String - The full data URL (e.g., 'data:image/png;base64,...').
 * @returns {Promise<string>} - The public URL of the uploaded file.
 */
async function uploadBase64ToStorage(bucketName, folderPath, base64String) {
  if (!base64String || !base64String.startsWith('data:')) {
    return base64String; // Return as is if not a data URL
  }

  try {
    const mimeType = base64String.split(';')[0].split(':')[1];
    const extension = mimeType.split('/')[1] || 'bin';
    const base64Data = base64String.split(',')[1];
    const buffer = Buffer.from(base64Data, 'base64');
    
    // Create a unique file name
    const fileName = `${folderPath}/${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;

    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, buffer, {
        contentType: mimeType,
        upsert: true
      });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    return publicUrl;
  } catch (error) {
    console.error(`Error uploading to Supabase Storage (${bucketName}):`, error);
    throw error;
  }
}

module.exports = {
  uploadBase64ToStorage
};
