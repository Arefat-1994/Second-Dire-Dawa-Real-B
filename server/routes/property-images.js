const express = require('express');
const router = express.Router();
const supabase = require('../config/db');

// Get images for a property
router.get('/property/:propertyId', async (req, res) => {
  try {
    const { data, error } = await supabase.from('property_images').select('*').eq('property_id', req.params.propertyId).order('image_type').order('created_at');
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    console.error('Error fetching property images:', error);
    res.status(500).json({ success: false, message: 'Server error fetching property images', error: error.message, details: error.details });
  }
});

const { uploadBase64ToStorage } = require('../utils/storage');

// Upload property image
router.post('/', async (req, res) => {
  try {
    const { property_id, image_url, image_type, uploaded_by } = req.body;
    if (!property_id || !image_url) return res.status(400).json({ message: 'Property ID and image URL are required' });

    let finalUrl = image_url;

    // Use our utility to handle the storage upload if it's a data URL
    if (image_url.startsWith('data:')) {
      finalUrl = await uploadBase64ToStorage('property-images', property_id, image_url);
    }

    const { data, error } = await supabase.from('property_images')
      .insert({ property_id, image_url: finalUrl, image_type: image_type || 'gallery', uploaded_by })
      .select('id').single();
    
    if (error) throw error;

    if (image_type === 'main') {
      await supabase.from('properties').update({ main_image: finalUrl }).eq('id', property_id);
    } else {
      const { data: prop } = await supabase.from('properties').select('main_image').eq('id', property_id).single();
      if (prop && !prop.main_image) {
        await supabase.from('properties').update({ main_image: finalUrl }).eq('id', property_id);
      }
    }

    res.json({ id: data.id, image_url: finalUrl, message: 'Image uploaded successfully' });
  } catch (error) {
    console.error('Error in POST /property-images:', error);
    res.status(500).json({ message: 'Server error uploading property image', error: error.message, details: error.details });
  }
});

// Delete property image
router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase.from('property_images').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting property image:', error);
    res.status(500).json({ success: false, message: 'Server error deleting property image', error: error.message, details: error.details });
  }
});

module.exports = router;
