// mongo-init/init.js — local docker parity for `bloodbank`.
// Re-runnable: uses createCollection (ignored if exists) + createIndexes.
//
// Mirrors Backend/src/models/*.js (all 11+ collections).
const DB_NAME = 'bloodbank';

db = db.getSiblingDB(DB_NAME);

const collections = [
  'users',
  'donors',
  'bloodrequests',
  'bloodunits',
  'otps',
  'auditlogs',
  'donations',
  'hospitals',
  'bloodbanks',
  'notifications',
  'messages',
  'districts',
  'inventorysummaries',
];

for (const name of collections) {
  try {
    db.createCollection(name);
  } catch (e) {
    if (e && e.code !== 48) throw e;
  }
}

// --- users ---
db.getCollection('users').createIndexes([
  { key: { staffId: 1 }, name: 'staffId_1', unique: true },
  { key: { role: 1, districtId: 1 }, name: 'role_1_districtId_1' },
  { key: { email: 1 }, name: 'email_1', sparse: true },
  { key: { active: 1 }, name: 'active_1' },
]);

// --- donors ---
db.getCollection('donors').createIndexes([
  { key: { donorId: 1 }, name: 'donorId_1', unique: true },
  { key: { mobile: 1 }, name: 'mobile_1', unique: true },
  { key: { email: 1 }, name: 'email_1', unique: true, sparse: true },
  { key: { bloodGroup: 1, district: 1 }, name: 'bloodGroup_1_district_1' },
  { key: { districtId: 1 }, name: 'districtId_1' },
  { key: { districtId: 1, bloodGroup: 1, status: 1 }, name: 'districtId_1_bloodGroup_1_status_1' },
  { key: { districtId: 1, createdAt: -1 }, name: 'districtId_1_createdAt_-1' },
  { key: { location: '2dsphere' }, name: 'location_2dsphere', sparse: true },
  { key: { createdAt: -1 }, name: 'createdAt_-1' },
]);

// --- bloodRequests (physical: bloodrequests) ---
db.getCollection('bloodrequests').createIndexes([
  { key: { requestId: 1 }, name: 'requestId_1', unique: true },
  { key: { districtId: 1, bloodGroup: 1, status: 1 }, name: 'districtId_1_bloodGroup_1_status_1' },
  { key: { hospitalId: 1, createdAt: -1 }, name: 'hospitalId_1_createdAt_-1' },
  { key: { groupId: 1 }, name: 'groupId_1' },
  { key: { status: 1, priority: 1, createdAt: -1 }, name: 'status_1_priority_1_createdAt_-1' },
]);

// --- bloodUnits (physical: bloodunits) ---
db.getCollection('bloodunits').createIndexes([
  { key: { unitCode: 1 }, name: 'unitCode_1', unique: true },
  { key: { districtId: 1, bloodGroup: 1, status: 1, expiryDate: 1 }, name: 'districtId_1_bloodGroup_1_status_1_expiryDate_1' },
  { key: { bloodGroup: 1, district: 1, status: 1 }, name: 'bloodGroup_1_district_1_status_1' },
  { key: { status: 1, expiryDate: 1 }, name: 'status_1_expiryDate_1' },
  { key: { expiryDate: 1 }, name: 'expiryDate_1' },
]);

// --- otps ---
db.getCollection('otps').createIndexes([
  { key: { targetHash: 1, purpose: 1 }, name: 'targetHash_1_purpose_1' },
  { key: { createdAt: 1 }, name: 'createdAt_1_ttl_300', expireAfterSeconds: 300 },
  { key: { expiresAt: 1 }, name: 'expiresAt_1', expireAfterSeconds: 0 },
]);

// --- auditLogs (physical: auditlogs) ---
db.getCollection('auditlogs').createIndexes([
  { key: { at: 1 }, name: 'at_1', expireAfterSeconds: 15552000 },
  { key: { actorId: 1, at: -1 }, name: 'actorId_1_at_-1' },
  { key: { entity: 1, entityId: 1, at: -1 }, name: 'entity_1_entityId_1_at_-1' },
]);

// --- donations ---
db.getCollection('donations').createIndexes([
  { key: { donationId: 1 }, name: 'donationId_1', unique: true },
  { key: { districtId: 1, bloodGroup: 1, status: 1, createdAt: -1 }, name: 'districtId_1_bloodGroup_1_status_1_createdAt_-1' },
  { key: { mobile: 1, createdAt: -1 }, name: 'mobile_1_createdAt_-1' },
  { key: { hospitalId: 1, createdAt: -1 }, name: 'hospitalId_1_createdAt_-1' },
]);

// --- hospitals ---
db.getCollection('hospitals').createIndexes([
  { key: { registrationNumber: 1 }, name: 'registrationNumber_1', unique: true },
  { key: { email: 1 }, name: 'email_1', unique: true },
  { key: { districtId: 1, active: 1 }, name: 'districtId_1_active_1' },
  { key: { createdAt: -1 }, name: 'createdAt_-1' },
]);

// --- bloodbanks ---
db.getCollection('bloodbanks').createIndexes([
  { key: { bankId: 1 }, name: 'bankId_1', unique: true },
  { key: { districtId: 1 }, name: 'districtId_1' },
]);

// --- notifications ---
db.getCollection('notifications').createIndexes([
  { key: { audience: 1, recipientId: 1, read: 1, createdAt: -1 }, name: 'audience_1_recipientId_1_read_1_createdAt_-1' },
  { key: { districtId: 1, read: 1, createdAt: -1 }, name: 'districtId_1_read_1_createdAt_-1' },
  { key: { createdAt: 1 }, name: 'createdAt_1_ttl_90d', expireAfterSeconds: 7776000 },
]);

// --- messages ---
db.getCollection('messages').createIndexes([
  { key: { messageId: 1 }, name: 'messageId_1', unique: true },
  { key: { fromDistrictId: 1, status: 1, createdAt: -1 }, name: 'fromDistrictId_1_status_1_createdAt_-1' },
  { key: { fromId: 1, createdAt: -1 }, name: 'fromId_1_createdAt_-1' },
]);

// --- districts ---
db.getCollection('districts').createIndexes([
  { key: { code: 1 }, name: 'code_1', unique: true },
  { key: { state: 1 }, name: 'state_1' },
]);

// --- inventorysummaries ---
db.getCollection('inventorysummaries').createIndexes([
  { key: { districtId: 1, bloodGroup: 1, component: 1 }, name: 'districtId_1_bloodGroup_1_component_1', unique: true },
]);

print(`mongo-init done for db '${DB_NAME}'`);
