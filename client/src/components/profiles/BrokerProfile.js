import React, { useState, useEffect, useCallback } from 'react';
import './BrokerProfile.css';
import axios from 'axios';

const BrokerProfile = ({ user, onComplete }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    full_name: user.name || '',
    phone_number: user.phone || '',
    address: '',
    profile_photo: '',
    id_document: '',
    broker_license: '',
    license_number: ''
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const [docPreview, setDocPreview] = useState(null);
  const [licensePreview, setLicensePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [canEditPersonal, setCanEditPersonal] = useState(false);

  const checkEditPermission = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/profiles/check-edit-permission/${user.id}`);
      setCanEditPersonal(res.data.canEdit);
    } catch (error) {
      setCanEditPersonal(false);
    }
  }, [user.id]);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/profiles/broker/${user.id}`);
      setProfile(response.data);
      setFormData({
        full_name: response.data.full_name,
        phone_number: response.data.phone_number || '',
        address: response.data.address || '',
        profile_photo: response.data.profile_photo || '',
        id_document: response.data.id_document || '',
        broker_license: response.data.broker_license || '',
        license_number: response.data.license_number || ''
      });
      if (response.data.profile_photo) setPhotoPreview(response.data.profile_photo);
      if (response.data.id_document) setDocPreview(response.data.id_document);
      if (response.data.broker_license) setLicensePreview(response.data.broker_license);
      setIsEditing(false); // Default to view mode if profile exists
    } catch (error) {
      if (error.response?.status !== 404) {
        console.error('Error fetching profile:', error);
      }
      setIsEditing(true); // Default to edit mode if no profile exists
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchProfile();
    checkEditPermission();
  }, [fetchProfile, checkEditPermission]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRequestEdit = async () => {
    if (!window.confirm('Are you sure you want to request permission to edit your personal profile information (Name, Phone, Address, License)? This will notify the admin team.')) {
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/profiles/broker/request-edit', {
        user_id: user.id,
        profile_id: profile.id
      });
      alert('✅ Edit request sent successfully! Admin will review your request. You can still update your photo and other documents normally.');
    } catch (error) {
      console.error('Error requesting edit:', error);
      alert('❌ Failed to send edit request. You may already have a pending request.');
    }
  };

  const handleFileUpload = (e, field, setPreview) => {
    const file = e.target.files[0];
    if (file) {
      const maxSize = field === 'profile_photo' ? 5 : 10;
      if (file.size > maxSize * 1024 * 1024) {
        alert(`File size must be less than ${maxSize}MB`);
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, [field]: reader.result });
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (profile?.profile_status === 'approved' || (profile?.profile_status === 'pending' && !canEditPersonal)) {
      // Only allow photo/doc updates for approved or pending (locked) profiles
      if (!formData.profile_photo) {
        alert('Please select a profile photo to update');
        return;
      }
    } else {
      // Full validation for new or rejected profiles
      if (!formData.full_name || !formData.phone_number || !formData.license_number) {
        alert('Please fill in all required fields');
        return;
      }

      if (!formData.profile_photo || !formData.id_document || !formData.broker_license) {
        alert('Please upload all required documents');
        return;
      }
    }

    setSubmitting(true);

    try {
      if (profile) {
        // Update existing profile - include user_id for storage folder consistency
        await axios.put(`http://localhost:5000/api/profiles/broker/${profile.id}`, {
          ...formData,
          user_id: user.id
        });
        alert('✅ Profile updated successfully!');
      } else {
        // Create new profile
        await axios.post('http://localhost:5000/api/profiles/broker', {
          ...formData,
          user_id: user.id
        });
        alert('✅ Profile created successfully! Waiting for admin approval.');
      }
      
      if (onComplete) onComplete();
    } catch (error) {
      console.error('Error saving profile:', error);
      const errorMsg = error.response?.data?.message || 'Failed to save profile';
      const errorDetail = error.response?.data?.error || '';
      alert(`❌ ${errorMsg}\n${errorDetail}\nPlease try again.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="profile-loading">Loading profile...</div>;
  }

  return (
    <div className="broker-profile">
      <div className="profile-header">
        <div className="header-content">
          <h2>🤝 Broker Profile</h2>
          <p>{profile ? 'Manage your broker profile and license' : 'Complete your profile to start managing properties'}</p>
        </div>
        {profile && (
          <div className="header-actions">
            <button 
              type="button"
              className="btn-view-profile"
              onClick={() => setShowViewModal(true)}
            >
              👁️ View Full Profile
            </button>
            <button 
              type="button"
              className={`btn-request-edit ${isEditing ? 'active' : ''}`}
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? '🚫 Cancel Edit' : '✏️ Change Photo/Docs'}
            </button>
            {!canEditPersonal && profile && (
              <button 
                type="button"
                className="btn-request-full-edit"
                onClick={handleRequestEdit}
              >
                🔐 Request Info Update
              </button>
            )}
          </div>
        )}
      </div>

      {canEditPersonal && (
        <div className="permission-alert-banner">
          <span className="icon">🔓</span>
          <p>Admin has granted you permission to edit your personal and broker license information. Please update your details below.</p>
        </div>
      )}

      {profile && (
        <div className={`profile-status-banner ${profile.profile_status}`}>
          {profile.profile_status === 'pending' && (
            <>
              <span className="status-icon">⏳</span>
              <div>
                <strong>Profile Pending Approval</strong>
                <p>Your broker profile is being reviewed by our admin team</p>
              </div>
            </>
          )}
          {profile.profile_status === 'approved' && (
            <>
              <span className="status-icon">✅</span>
              <div>
                <strong>Profile Approved</strong>
                <p>You can now manage properties and agreements</p>
              </div>
            </>
          )}
          {profile.profile_status === 'rejected' && (
            <>
              <span className="status-icon">❌</span>
              <div>
                <strong>Profile Rejected</strong>
                <p>Reason: {profile.rejection_reason || 'Please contact support'}</p>
              </div>
            </>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className={`profile-form ${!isEditing && profile ? 'view-mode' : ''}`}>
        <div className="form-section">
          <h3>Personal Information</h3>
          {isEditing && profile && !canEditPersonal && profile.profile_status !== 'rejected' && (
            <p className="section-hint">Personal details are locked. Use "Request Info Update" to change name, phone, address, or license info.</p>
          )}
          {profile?.profile_status === 'rejected' && (
            <p className="section-hint" style={{ color: '#e53e3e', fontWeight: '600' }}>⚠️ Please correct the information that was rejected by the admin.</p>
          )}
          
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              required
              placeholder="Enter your full name"
              disabled={profile && profile.profile_status !== 'rejected' && !canEditPersonal}
            />
          </div>

          <div className="form-group">
            <label>Phone Number *</label>
            <input
              type="tel"
              name="phone_number"
              value={formData.phone_number}
              onChange={handleChange}
              required
              placeholder="e.g., +251912345678"
              disabled={profile && profile.profile_status !== 'rejected' && !canEditPersonal}
            />
          </div>

          <div className="form-group">
            <label>Address</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows="3"
              placeholder="Enter your address"
              disabled={profile && profile.profile_status !== 'rejected' && !canEditPersonal}
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Broker License Information</h3>
          
          <div className="form-group">
            <label>License Number *</label>
            <input
              type="text"
              name="license_number"
              value={formData.license_number}
              onChange={handleChange}
              required
              placeholder="Enter your broker license number"
              disabled={profile && profile.profile_status !== 'rejected' && !canEditPersonal}
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Profile Photo *</h3>
          <div className="upload-area">
            {photoPreview ? (
              <div className="preview-container">
                <img src={photoPreview} alt="Profile" className="photo-preview" />
                {isEditing && (
                  <button
                    type="button"
                    className="btn-change"
                    onClick={() => document.getElementById('photo-input').click()}
                  >
                    Change Photo
                  </button>
                )}
              </div>
            ) : (
              <div 
                className={`upload-placeholder ${!isEditing ? 'disabled' : ''}`} 
                onClick={!isEditing ? undefined : () => document.getElementById('photo-input').click()}
              >
                <span className="upload-icon">📷</span>
                <p>{!isEditing ? 'No photo' : 'Click to upload profile photo'}</p>
                <small>JPG, PNG (Max 5MB)</small>
              </div>
            )}
            {isEditing && (
              <input
                id="photo-input"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, 'profile_photo', setPhotoPreview)}
                style={{ display: 'none' }}
              />
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>ID Document *</h3>
          <p className="section-hint">
            {isEditing ? 'Upload a clear photo of your ID card, passport, or driver\'s license' : 'Identification document provided'}
          </p>
          <div className="upload-area">
            {docPreview ? (
              <div className="preview-container">
                <img src={docPreview} alt="ID Document" className="doc-preview" />
                {isEditing && (
                  <button
                    type="button"
                    className="btn-change"
                    onClick={() => document.getElementById('doc-input').click()}
                  >
                    Change Document
                  </button>
                )}
              </div>
            ) : (
              <div 
                className={`upload-placeholder ${!isEditing ? 'disabled' : ''}`} 
                onClick={!isEditing ? undefined : () => document.getElementById('doc-input').click()}
              >
                <span className="upload-icon">📄</span>
                <p>{!isEditing ? 'No document' : 'Click to upload ID document'}</p>
                <small>JPG, PNG, PDF (Max 10MB)</small>
              </div>
            )}
            {isEditing && (
              <input
                id="doc-input"
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => handleFileUpload(e, 'id_document', setDocPreview)}
                style={{ display: 'none' }}
              />
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>Broker License Document *</h3>
          <p className="section-hint">
            {isEditing ? 'Upload your official broker license certificate' : 'License verification provided'}
          </p>
          <div className="upload-area">
            {licensePreview ? (
              <div className="preview-container">
                <img src={licensePreview} alt="Broker License" className="doc-preview" />
                {isEditing && (
                  <button
                    type="button"
                    className="btn-change"
                    onClick={() => document.getElementById('license-input').click()}
                  >
                    Change License
                  </button>
                )}
              </div>
            ) : (
              <div 
                className={`upload-placeholder ${!isEditing ? 'disabled' : ''}`} 
                onClick={!isEditing ? undefined : () => document.getElementById('license-input').click()}
              >
                <span className="upload-icon">📜</span>
                <p>{!isEditing ? 'No license' : 'Click to upload broker license'}</p>
                <small>JPG, PNG, PDF (Max 10MB)</small>
              </div>
            )}
            {isEditing && (
              <input
                id="license-input"
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => handleFileUpload(e, 'broker_license', setLicensePreview)}
                style={{ display: 'none' }}
              />
            )}
          </div>
        </div>

        {(isEditing || !profile || profile.profile_status === 'rejected') && (
          <div className="form-actions">
            <button
              type="submit"
              className="btn-submit"
              disabled={submitting}
            >
              {submitting ? '⏳ Submitting...' : profile ? '💾 Save Changes' : '✅ Submit for Approval'}
            </button>
          </div>
        )}

        {!profile && (
          <div className="info-box">
            <h4>📋 What happens next?</h4>
            <ol>
              <li>Your broker profile and license will be verified by our admin team</li>
              <li>You'll receive a notification once approved</li>
              <li>After approval, you can manage properties and create agreements</li>
            </ol>
          </div>
        )}
      </form>

      {/* View Profile Modal */}
      {showViewModal && profile && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>👤 Full Profile Information</h3>
              <button 
                className="modal-close"
                onClick={() => setShowViewModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="profile-view-section">
                <h4>Personal & License Information</h4>
                <div className="view-field">
                  <label>Full Name:</label>
                  <span>{profile.full_name}</span>
                </div>
                <div className="view-field">
                  <label>Email:</label>
                  <span>{user.email}</span>
                </div>
                <div className="view-field">
                  <label>Phone Number:</label>
                  <span>{profile.phone_number}</span>
                </div>
                <div className="view-field">
                  <label>Address:</label>
                  <span>{profile.address || 'Not provided'}</span>
                </div>
                <div className="view-field">
                  <label>License Number:</label>
                  <span>{profile.license_number}</span>
                </div>
                <div className="view-field">
                  <label>Profile Status:</label>
                  <span className={`status-badge ${profile.profile_status || 'pending'}`}>
                    {(profile.profile_status || 'pending').charAt(0).toUpperCase() + (profile.profile_status || 'pending').slice(1)}
                  </span>
                </div>
              </div>

              <div className="profile-view-section">
                <h4>Documents</h4>
                <div className="document-preview-grid">
                  <div className="view-field-vertical">
                    <label>Profile Photo</label>
                    {profile.profile_photo ? (
                      <img src={profile.profile_photo} alt="Profile" className="modal-photo-preview" />
                    ) : (
                      <span>No photo uploaded</span>
                    )}
                  </div>
                  <div className="view-field-vertical">
                    <label>ID Document</label>
                    {profile.id_document ? (
                      <div className="doc-viewer-box">
                        {profile.id_document.includes('pdf') ? (
                          <div className="pdf-placeholder">📄 PDF Document</div>
                        ) : (
                          <img src={profile.id_document} alt="ID Document" className="modal-doc-preview" />
                        )}
                      </div>
                    ) : (
                      <span>No document uploaded</span>
                    )}
                  </div>
                  <div className="view-field-vertical">
                    <label>Broker License</label>
                    {profile.broker_license ? (
                      <div className="doc-viewer-box">
                        {profile.broker_license.includes('pdf') ? (
                          <div className="pdf-placeholder">🤝 PDF License</div>
                        ) : (
                          <img src={profile.broker_license} alt="Broker License" className="modal-doc-preview" />
                        )}
                      </div>
                    ) : (
                      <span>No license uploaded</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrokerProfile;
