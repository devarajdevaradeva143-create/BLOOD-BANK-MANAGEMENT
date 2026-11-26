// Backend/src/constants/enums.js
// Single source of truth for shared enums. Import in models, schemas, validators.

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const GENDERS = ['Male', 'Female', 'Other', 'Transgender'];

export const ROLES = ['DistrictAdmin', 'SuperAdmin', 'Donor', 'Hospital'];

export const USER_ROLES = ['DistrictAdmin', 'SuperAdmin'];

export const DONOR_STATUSES = ['Registered', 'Deferred', 'Donated'];

export const REQUEST_STATUSES = ['submitted', 'approved', 'fulfilled', 'cancelled'];

export const REQUEST_TYPES = ['emergency', 'normal'];

export const REQUEST_CATEGORIES = ['emergency', 'routine', 'surgery', 'icu'];

export const REQUEST_PRIORITIES = ['critical', 'high', 'normal'];

export const UNIT_COMPONENTS = ['wholeBlood', 'prbc', 'ffp', 'platelets', 'cryo'];

export const UNIT_TEST_STATUSES = ['Pending', 'Passed', 'Failed'];

export const UNIT_STATUSES = [
  'Available',
  'UnderTesting',
  'Reserved',
  'Used',
  'Expired',
  'Discarded',
];

export const DONATION_STATUSES = ['pending', 'approved', 'completed', 'cancelled'];

export const HOSPITAL_TYPES = ['Government', 'Private', 'Trust', 'Other'];

export const HOSPITAL_STATUSES = ['Active', 'Inactive'];

export const BLOOD_BANK_STATUSES = ['Active', 'Inactive'];

export const NOTIFICATION_AUDIENCES = ['district', 'donor', 'hospital'];

export const NOTIFICATION_TYPES = [
  'request',
  'donation',
  'stock',
  'testing',
  'expiry',
  'message',
  'system',
];

export const MESSAGE_STATUSES = ['unread', 'read', 'replied'];

export const MESSAGE_ROLES = ['DistrictAdmin', 'SuperAdmin'];

export const OTP_PURPOSES = ['donor', 'request', 'reset', 'donation'];

export const GENDERS_ALL = GENDERS;
