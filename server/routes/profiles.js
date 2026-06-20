const express = require('express');
const router = express.Router();
const supabase = require('../config/db');

const profileTableMap = {
  customer: 'customer_profiles',
  owner: 'owner_profiles',
  broker: 'broker_profiles',
};

// ============================================================================
// CUSTOMER PROFILE ROUTES
// ============================================================================

const { uploadBase64ToStorage } = require('../utils/storage');

router.get('/customer', async (req, res) => {
  try {
    const { data, error } = await supabase.from('customer_profiles').select('*, users(name, email)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(p => ({ ...p, user_name: p.users?.name, user_email: p.users?.email })));
  } catch (error) {
    console.error('Error in GET /api/profiles/customer:', error);
    res.status(500).json({ success: false, message: 'Server error fetching customer profiles', error: error.message, details: error.details });
  }
});

router.get('/customer/:userId', async (req, res) => {
  try {
    const { data: profile } = await supabase.from('customer_profiles').select('*, users(name, email, phone)').eq('user_id', req.params.userId).single();
    if (!profile) {
      const { data: user } = await supabase.from('users').select('id, name, email, phone').eq('id', req.params.userId).single();
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json(user);
    }
    res.json({ ...profile, name: profile.users?.name, email: profile.users?.email, phone: profile.users?.phone });
  } catch (error) {
    console.error('Error in GET /profiles/customer/:userId:', error);
    res.status(500).json({ success: false, message: 'Server error fetching customer profile', error: error.message, details: error.details });
  }
});

router.post('/customer', async (req, res) => {
  try {
    let { user_id, full_name, phone_number, address, profile_photo, id_document } = req.body;
    const { data: existing } = await supabase.from('customer_profiles').select('id').eq('user_id', user_id).single();
    if (existing) return res.status(400).json({ message: 'Profile already exists' });

    // Upload files to storage if they are base64
    if (profile_photo && profile_photo.startsWith('data:')) {
      profile_photo = await uploadBase64ToStorage('profiles', `customer/${user_id}/photo`, profile_photo);
    }
    if (id_document && id_document.startsWith('data:')) {
      id_document = await uploadBase64ToStorage('profiles', `customer/${user_id}/id`, id_document);
    }

    const { data, error } = await supabase.from('customer_profiles')
      .insert({ user_id, full_name, phone_number, address, profile_photo, id_document, profile_status: 'pending' })
      .select('id').single();
    if (error) throw error;

    await supabase.from('users').update({ profile_completed: true }).eq('id', user_id);
    res.status(201).json({ message: 'Profile created successfully. Waiting for admin approval.', profileId: data.id });
  } catch (error) {
    console.error('Error in POST /customer:', error);
    res.status(500).json({ message: 'Server error saving customer profile', error: error.message, details: error.details });
  }
});

router.put('/customer/:id', async (req, res) => {
  try {
    let { full_name, phone_number, address, profile_photo, id_document, user_id } = req.body;
    
    // Upload files to storage if they are base64
    if (profile_photo && profile_photo.startsWith('data:')) {
      profile_photo = await uploadBase64ToStorage('profiles', `customer/${user_id || 'edit'}/photo`, profile_photo);
    }
    if (id_document && id_document.startsWith('data:')) {
      id_document = await uploadBase64ToStorage('profiles', `customer/${user_id || 'edit'}/id`, id_document);
    }

    const { error } = await supabase.from('customer_profiles')
      .update({ full_name, phone_number, address, profile_photo, id_document })
      .eq('id', req.params.id);
    if (error) throw error;
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error in PUT /customer:', error);
    res.status(500).json({ message: 'Server error updating customer profile', error: error.message, details: error.details });
  }
});

router.post('/customer/request-edit', async (req, res) => {
  try {
    const { user_id, profile_id } = req.body;
    const { data: existing } = await supabase.from('profile_edit_requests').select('id').eq('user_id', user_id).eq('status', 'pending').single();
    if (existing) return res.status(400).json({ message: 'You already have a pending edit request' });

    await supabase.from('profile_edit_requests').insert({ user_id, profile_id, request_type: 'customer', status: 'pending' });

    const { data: user } = await supabase.from('users').select('name').eq('id', user_id).single();
    const { data: admins } = await supabase.from('users').select('id').eq('role', 'admin');
    if (admins?.length) {
      await supabase.from('notifications').insert(admins.map(a => ({ user_id: a.id, title: 'Profile Edit Request', message: `Customer ${user?.name} has requested permission to edit their profile`, type: 'info' })));
    }
  } catch (error) {
    console.error('Error in customer request-edit:', error);
    res.status(500).json({ message: 'Server error requesting profile edit', error: error.message, details: error.details });
  }
});

// ============================================================================
// OWNER PROFILE ROUTES
// ============================================================================

router.get('/owner', async (req, res) => {
  try {
    const { data, error } = await supabase.from('owner_profiles').select('*, users(name, email)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(p => ({ ...p, user_name: p.users?.name, user_email: p.users?.email })));
  } catch (error) {
    console.error('Error in GET /api/profiles/owner:', error);
    res.status(500).json({ success: false, message: 'Server error fetching owner profiles', error: error.message, details: error.details });
  }
});

router.get('/owner/:userId', async (req, res) => {
  try {
    const { data: profile } = await supabase.from('owner_profiles').select('*, users(name, email, phone)').eq('user_id', req.params.userId).single();
    if (!profile) {
      const { data: user } = await supabase.from('users').select('id, name, email, phone').eq('id', req.params.userId).single();
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json(user);
    }
    res.json({ ...profile, name: profile.users?.name, email: profile.users?.email, phone: profile.users?.phone });
  } catch (error) {
    console.error('Error in GET /profiles/owner/:userId:', error);
    res.status(500).json({ success: false, message: 'Server error fetching owner profile', error: error.message, details: error.details });
  }
});

router.post('/owner', async (req, res) => {
  try {
    let { user_id, full_name, phone_number, address, profile_photo, id_document, business_license } = req.body;
    const { data: existing } = await supabase.from('owner_profiles').select('id').eq('user_id', user_id).single();
    if (existing) return res.status(400).json({ message: 'Profile already exists' });

    // Upload files to storage if they are base64
    if (profile_photo && profile_photo.startsWith('data:')) {
      profile_photo = await uploadBase64ToStorage('profiles', `owner/${user_id}/photo`, profile_photo);
    }
    if (id_document && id_document.startsWith('data:')) {
      id_document = await uploadBase64ToStorage('profiles', `owner/${user_id}/id`, id_document);
    }
    if (business_license && business_license.startsWith('data:')) {
      business_license = await uploadBase64ToStorage('profiles', `owner/${user_id}/license`, business_license);
    }

    const { data, error } = await supabase.from('owner_profiles')
      .insert({ user_id, full_name, phone_number, address, profile_photo, id_document, business_license, profile_status: 'pending' })
      .select('id').single();
    if (error) throw error;

    await supabase.from('users').update({ profile_completed: true }).eq('id', user_id);
    res.status(201).json({ message: 'Profile created successfully. Waiting for admin approval.', profileId: data.id });
  } catch (error) {
    console.error('Error in POST /owner:', error);
    res.status(500).json({ message: 'Server error saving owner profile', error: error.message, details: error.details });
  }
});

router.put('/owner/:id', async (req, res) => {
  try {
    let { full_name, phone_number, address, profile_photo, id_document, business_license, user_id } = req.body;
    
    // Upload files to storage if they are base64
    if (profile_photo && profile_photo.startsWith('data:')) {
      profile_photo = await uploadBase64ToStorage('profiles', `owner/${user_id || 'edit'}/photo`, profile_photo);
    }
    if (id_document && id_document.startsWith('data:')) {
      id_document = await uploadBase64ToStorage('profiles', `owner/${user_id || 'edit'}/id`, id_document);
    }
    if (business_license && business_license.startsWith('data:')) {
      business_license = await uploadBase64ToStorage('profiles', `owner/${user_id || 'edit'}/license`, business_license);
    }

    const { error } = await supabase.from('owner_profiles').update({ full_name, phone_number, address, profile_photo, id_document, business_license }).eq('id', req.params.id);
    if (error) throw error;
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error in PUT /owner:', error);
    res.status(500).json({ message: 'Server error updating owner profile', error: error.message, details: error.details });
  }
});

// ============================================================================
// BROKER PROFILE ROUTES
// ============================================================================

router.get('/broker', async (req, res) => {
  try {
    const { data, error } = await supabase.from('broker_profiles').select('*, users(name, email)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(p => ({ ...p, user_name: p.users?.name, user_email: p.users?.email })));
  } catch (error) {
    console.error('Error in GET /api/profiles/broker:', error);
    res.status(500).json({ success: false, message: 'Server error fetching broker profiles', error: error.message, details: error.details });
  }
});

router.get('/broker/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase.from('broker_profiles').select('*').eq('user_id', req.params.userId).single();
    if (error || !data) return res.status(404).json({ message: 'Profile not found' });
    res.json(data);
  } catch (error) {
    console.error('Error in GET /profiles/broker/:userId:', error);
    res.status(500).json({ success: false, message: 'Server error fetching broker profile', error: error.message, details: error.details });
  }
});

router.post('/broker', async (req, res) => {
  try {
    let { user_id, full_name, phone_number, address, profile_photo, id_document, broker_license, license_number } = req.body;
    const { data: existing } = await supabase.from('broker_profiles').select('id').eq('user_id', user_id).single();
    if (existing) return res.status(400).json({ message: 'Profile already exists' });

    // Upload files to storage if they are base64
    if (profile_photo && profile_photo.startsWith('data:')) {
      profile_photo = await uploadBase64ToStorage('profiles', `broker/${user_id}/photo`, profile_photo);
    }
    if (id_document && id_document.startsWith('data:')) {
      id_document = await uploadBase64ToStorage('profiles', `broker/${user_id}/id`, id_document);
    }
    if (broker_license && broker_license.startsWith('data:')) {
      broker_license = await uploadBase64ToStorage('profiles', `broker/${user_id}/license`, broker_license);
    }

    const { data, error } = await supabase.from('broker_profiles')
      .insert({ user_id, full_name, phone_number, address, profile_photo, id_document, broker_license, license_number, profile_status: 'pending' })
      .select('id').single();
    if (error) throw error;

    await supabase.from('users').update({ profile_completed: true }).eq('id', user_id);
    res.status(201).json({ message: 'Profile created successfully. Waiting for admin approval.', profileId: data.id });
  } catch (error) {
    console.error('Error in POST /broker:', error);
    res.status(500).json({ message: 'Server error saving broker profile', error: error.message, details: error.details });
  }
});

router.put('/broker/:id', async (req, res) => {
  try {
    let { full_name, phone_number, address, profile_photo, id_document, broker_license, license_number, user_id } = req.body;
    
    // Upload files to storage if they are base64
    if (profile_photo && profile_photo.startsWith('data:')) {
      profile_photo = await uploadBase64ToStorage('profiles', `broker/${user_id || 'edit'}/photo`, profile_photo);
    }
    if (id_document && id_document.startsWith('data:')) {
      id_document = await uploadBase64ToStorage('profiles', `broker/${user_id || 'edit'}/id`, id_document);
    }
    if (broker_license && broker_license.startsWith('data:')) {
      broker_license = await uploadBase64ToStorage('profiles', `broker/${user_id || 'edit'}/license`, broker_license);
    }

    const { error } = await supabase.from('broker_profiles').update({ full_name, phone_number, address, profile_photo, id_document, broker_license, license_number }).eq('id', req.params.id);
    if (error) throw error;
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error in PUT /broker:', error);
    res.status(500).json({ message: 'Server error updating broker profile', error: error.message, details: error.details });
  }
});

// ============================================================================
// ADMIN PROFILE APPROVAL ROUTES
// ============================================================================

router.get('/pending', async (req, res) => {
  try {
    const [{ data: customers }, { data: owners }, { data: brokers }, { data: editRequests }] = await Promise.all([
      supabase.from('customer_profiles').select('*, users(name, email, phone)').eq('profile_status', 'pending'),
      supabase.from('owner_profiles').select('*, users(name, email, phone)').eq('profile_status', 'pending'),
      supabase.from('broker_profiles').select('*, users(name, email, phone)').eq('profile_status', 'pending'),
      supabase.from('profile_edit_requests').select('id').eq('status', 'pending')
    ]);

    const editRequestsCount = (editRequests || []).length;

    const fmt = (arr, type) => (arr || []).map(p => ({ 
      ...p, 
      user_name: p.users?.name, 
      user_email: p.users?.email, 
      user_phone: p.users?.phone,
      type: type 
    }));
    
    const c = fmt(customers, 'customer'), o = fmt(owners, 'owner'), b = fmt(brokers, 'broker');
    const all = [...c, ...o, ...b];
    
    res.json({ 
      customers: c, 
      owners: o, 
      brokers: b, 
      all: all,
      total: all.length,
      pendingEditRequests: editRequestsCount
    });
  } catch (error) {
    console.error('Error in GET /profiles/pending:', error);
    res.status(500).json({ success: false, message: 'Server error fetching pending profiles', error: error.message, details: error.details });
  }
});

// ============================================================================
// PROFILE EDIT REQUESTS
// ============================================================================

router.post('/owner/request-edit', async (req, res) => {
  try {
    const { user_id, profile_id } = req.body;
    const { data: existing } = await supabase.from('profile_edit_requests').select('id').eq('user_id', user_id).eq('status', 'pending').single();
    if (existing) return res.status(400).json({ message: 'You already have a pending edit request' });

    await supabase.from('profile_edit_requests').insert({ user_id, profile_id, request_type: 'owner', status: 'pending' });

    const { data: user } = await supabase.from('users').select('name').eq('id', user_id).single();
    const { data: admins } = await supabase.from('users').select('id').eq('role', 'admin');
    if (admins?.length) {
      await supabase.from('notifications').insert(admins.map(a => ({ user_id: a.id, title: 'Profile Edit Request', message: `Owner ${user?.name} has requested permission to edit their profile`, type: 'info' })));
    }
    res.status(201).json({ message: 'Edit request sent successfully' });
  } catch (error) {
    console.error('Error in owner request-edit:', error);
    res.status(500).json({ message: 'Server error requesting profile edit', error: error.message });
  }
});

router.post('/broker/request-edit', async (req, res) => {
  try {
    const { user_id, profile_id } = req.body;
    const { data: existing } = await supabase.from('profile_edit_requests').select('id').eq('user_id', user_id).eq('status', 'pending').single();
    if (existing) return res.status(400).json({ message: 'You already have a pending edit request' });

    await supabase.from('profile_edit_requests').insert({ user_id, profile_id, request_type: 'broker', status: 'pending' });

    const { data: user } = await supabase.from('users').select('name').eq('id', user_id).single();
    const { data: admins } = await supabase.from('users').select('id').eq('role', 'admin');
    if (admins?.length) {
      await supabase.from('notifications').insert(admins.map(a => ({ user_id: a.id, title: 'Profile Edit Request', message: `Broker ${user?.name} has requested permission to edit their profile`, type: 'info' })));
    }
    res.status(201).json({ message: 'Edit request sent successfully' });
  } catch (error) {
    console.error('Error in broker request-edit:', error);
    res.status(500).json({ message: 'Server error requesting profile edit', error: error.message });
  }
});

router.get('/admin/edit-requests', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profile_edit_requests')
      .select('*, users(name, email)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(r => ({ ...r, user_name: r.users?.name, user_email: r.users?.email })));
  } catch (error) {
    console.error('Error fetching edit requests:', error);
    res.status(500).json({ message: 'Server error fetching edit requests', error: error.message });
  }
});

router.post('/admin/approve-edit/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body; // 'approve' or 'reject'
    const status = action === 'approve' ? 'approved' : 'rejected';

    const { data: request, error } = await supabase.from('profile_edit_requests').update({ status }).eq('id', requestId).select('user_id, request_type').single();
    if (error) throw error;

    await supabase.from('notifications').insert({
      user_id: request.user_id,
      title: `Profile Edit Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: action === 'approve' ? 'Your request for profile editing has been approved. You can now edit your profile info.' : 'Your request for profile editing has been rejected.',
      type: action === 'approve' ? 'success' : 'error'
    });

    res.json({ message: `Edit request ${status}` });
  } catch (error) {
    console.error('Error approving/rejecting edit request:', error);
    res.status(500).json({ message: 'Server error updating edit request', error: error.message });
  }
});

router.get('/check-edit-permission/:userId', async (req, res) => {
  try {
    const { data: request } = await supabase
      .from('profile_edit_requests')
      .select('status')
      .eq('user_id', req.params.userId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    res.json({ canEdit: !!request });
  } catch (error) {
    res.json({ canEdit: false });
  }
});

// Shared helper for approve/reject/suspend/change-status
async function changeProfileStatus(profileType, profileId, newStatus, adminId, reason) {
  const tableName = profileTableMap[profileType];
  if (!tableName) throw new Error('Invalid profile type');

  const { data: profile } = await supabase.from(tableName).select('user_id, profile_status').eq('id', profileId).single();
  if (!profile) throw new Error('Profile not found');

  const previousStatus = profile.profile_status;
  const userId = profile.user_id;

  await supabase.from(tableName).update({
    profile_status: newStatus,
    approved_by: adminId,
    approved_at: new Date().toISOString(),
    rejection_reason: newStatus === 'rejected' || newStatus === 'suspended' ? (reason || null) : null,
  }).eq('id', profileId);

  await supabase.from('users').update({ profile_approved: newStatus === 'approved' }).eq('id', userId);

  await supabase.from('profile_status_history').insert({
    profile_id: profileId, profile_type: profileType,
    old_status: previousStatus, new_status: newStatus,
    changed_by: adminId, reason: reason || `Changed to ${newStatus}`,
  });

  const notifMessages = {
    approved: 'Your profile has been approved. You now have full access to all features.',
    rejected: `Your profile has been rejected. Reason: ${reason || 'See admin for details'}`,
    suspended: `Your profile has been suspended. Reason: ${reason || 'Contact support for details'}`,
    pending: 'Your profile status has been changed to pending review.',
  };
  const notifTypes = { approved: 'success', rejected: 'error', suspended: 'warning', pending: 'info' };

  await supabase.from('notifications').insert({
    user_id: userId, title: `Profile ${newStatus}`,
    message: notifMessages[newStatus], type: notifTypes[newStatus],
  });

  return { previousStatus, newStatus, userId };
}

router.post('/approve/:profileType/:profileId', async (req, res) => {
  try {
    const result = await changeProfileStatus(req.params.profileType, req.params.profileId, 'approved', req.body.adminId, null);
    res.json({ message: 'Profile approved successfully', ...result });
  } catch (error) {
    res.status(error.message === 'Profile not found' ? 404 : 500).json({ message: error.message });
  }
});

router.post('/suspend/:profileType/:profileId', async (req, res) => {
  try {
    const result = await changeProfileStatus(req.params.profileType, req.params.profileId, 'suspended', req.body.adminId, req.body.reason);
    res.json({ message: 'Profile suspended', ...result });
  } catch (error) {
    res.status(error.message === 'Profile not found' ? 404 : 500).json({ message: error.message });
  }
});

router.post('/reject/:profileType/:profileId', async (req, res) => {
  try {
    const result = await changeProfileStatus(req.params.profileType, req.params.profileId, 'rejected', req.body.adminId, req.body.rejectionReason);
    res.json({ message: 'Profile rejected', ...result });
  } catch (error) {
    res.status(error.message === 'Profile not found' ? 404 : 500).json({ message: error.message });
  }
});

router.post('/change-status/:profileType/:profileId', async (req, res) => {
  try {
    const { newStatus, adminId, reason } = req.body;
    const validStatuses = ['pending', 'approved', 'rejected', 'suspended'];
    if (!validStatuses.includes(newStatus)) return res.status(400).json({ message: 'Invalid status' });
    const result = await changeProfileStatus(req.params.profileType, req.params.profileId, newStatus, adminId, reason);
    res.json({ message: 'Profile status changed successfully', ...result });
  } catch (error) {
    res.status(error.message === 'Profile not found' ? 404 : 500).json({ message: error.message });
  }
});

router.get('/history/:profileType/:profileId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profile_status_history')
      .select('*, users(name)')
      .eq('profile_id', req.params.profileId)
      .eq('profile_type', req.params.profileType)
      .order('changed_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(h => ({ ...h, changed_by_name: h.users?.name })));
  } catch (error) {
    console.error('Error in GET /profiles/history/:profileType/:profileId:', error);
    res.status(500).json({ success: false, message: 'Server error fetching profile history', error: error.message, details: error.details });
  }
});

module.exports = router;
