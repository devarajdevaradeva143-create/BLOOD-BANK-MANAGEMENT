# Collections (DB: `bloodbank`)

Source of truth for shapes is `Backend/src/models/*.js`.
This doc mirrors those Mongoose schemas (field types, required, enums, indexes).
Collection names below are logical; Mongoose pluralizes
(`User` → `users`, `BloodRequest` → `bloodrequests`, etc.).

Blood groups enum (shared): `A+ | A- | B+ | B- | AB+ | AB- | O+ | O-`
Genders enum (shared): `Male | Female | Other | Transgender`

---

## 1. users (`src/models/User.js` → `users`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| staffId | String | YES | unique, `uppercase:true`, `trim:true` |
| name | String | YES | `trim:true` |
| role | String | YES | `DistrictAdmin \| SuperAdmin` |
| designation | String | no | `trim:true` |
| email | String | no | `lowercase:true`, `trim:true` |
| phone | String | no | `trim:true` |
| districtId | String | no | `trim:true`, `lowercase:true`, default `''` |
| pinHash | String | YES | bcrypt(`PIN + PIN_PEPPER`) |
| refreshTokens[] | Array | no | `{ tokenHash, expiresAt }`, `_id:false` |
| active | Boolean | no | default `true` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ staffId: 1 }` unique
- `{ role: 1, districtId: 1 }`
- `{ email: 1 }` sparse
- `{ active: 1 }`

---

## 2. donors (`src/models/Donor.js` → `donors`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| donorId | String | YES | unique, `trim:true` |
| fullName | String | YES | `trim:true`, `minlength:3` |
| dob | Date | no | |
| age | Number | no | `min:0, max:120` |
| gender | String | no | `Male \| Female \| Other \| Transgender` |
| bloodGroup | String | no | blood groups enum |
| mobile | String | YES | unique, `/^[6-9]\d{9}$/` |
| mobileVerified | Boolean | no | default `false` |
| email | String | no | `lowercase:true`, `trim:true`, unique sparse |
| passwordHash | String | no | `select:false` |
| refreshTokens[] | Array | no | `{ tokenHash, expiresAt }` |
| district | String | no | `trim:true` (display name) |
| districtId | String | no | `trim:true`, `lowercase:true` (canonical scope) |
| city | String | no | `trim:true` |
| pincode | String | no | `/^\d{6}$/` |
| address | String | no | `trim:true`, `minlength:10` |
| location | GeoJSON Point | no | `{ type:'Point', coordinates:[lng,lat] }` |
| eligibility | Map<Mixed> | no | default `{}` |
| consents | Map<Mixed> | no | default `{}` |
| status | String | no | `Registered \| Deferred \| Donated`, default `Registered` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ donorId: 1 }` unique
- `{ mobile: 1 }` unique
- `{ email: 1 }` unique sparse
- `{ bloodGroup: 1, district: 1 }`
- `{ districtId: 1 }`
- `{ districtId: 1, bloodGroup: 1, status: 1 }`
- `{ districtId: 1, createdAt: -1 }`
- `{ location: '2dsphere' }` sparse
- `{ createdAt: -1 }`

---

## 3. bloodRequests (`src/models/BloodRequest.js` → `bloodrequests`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| requestId | String | YES | unique, `trim:true` |
| patientName | String | YES | `trim:true` |
| patientAge | Number | no | `min:0, max:120` |
| gender | String | no | `Male \| Female \| Other \| Transgender` |
| bloodGroup | String | YES | blood groups enum |
| units | Number | YES | `min:1, max:50` |
| requiredDate | Date | no | |
| reason | String | no | `trim:true` |
| districtId | String | no | `trim:true`, `lowercase:true` |
| hospitalName | String | no | `trim:true` |
| hospitalAddress | String | no | `trim:true` |
| contact | String | no | `/^\d{10}$/` |
| contactVerified | Boolean | no | default `false` |
| requestType | String | no | `emergency \| normal` |
| category | String | no | original frontend category |
| priority | String | no | `critical \| high \| normal`, default `normal` |
| component | String | no | `trim:true` |
| ward | String | no | `trim:true` |
| requiredTime | String | no | `trim:true` |
| doctorName | String | no | `trim:true` |
| doctorId | String | no | `trim:true` |
| doctorDepartment | String | no | `trim:true` |
| doctorContact | String | no | `trim:true` |
| hospitalId | String | no | owning hospital (`Hospital._id`) |
| groupId | String | no | shared id for bulk submission |
| status | String | no | `submitted \| approved \| fulfilled \| cancelled`, default `submitted` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ requestId: 1 }` unique
- `{ districtId: 1, bloodGroup: 1, status: 1 }`
- `{ hospitalId: 1, createdAt: -1 }`
- `{ groupId: 1 }`
- `{ status: 1, priority: 1, createdAt: -1 }`

---

## 4. bloodUnits (`src/models/BloodUnit.js` → `bloodunits`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| unitCode | String | YES | unique, `trim:true` |
| bloodGroup | String | YES | blood groups enum |
| component | String | YES | `wholeBlood \| prbc \| ffp \| platelets \| cryo` |
| district | String | no | `trim:true` (display name) |
| districtId | String | no | `trim:true`, `lowercase:true` (canonical scope) |
| collectionDate | Date | no | |
| expiryDate | Date | no | indexed (expiry sweep) |
| storageLocation | String | no | `trim:true` |
| quantity | Number | no | `min:1` |
| collectionStaff | String | no | staffId |
| testStatus | String | no | `Pending \| Passed \| Failed`, default `Pending` |
| status | String | no | `Available \| UnderTesting \| Reserved \| Used \| Expired \| Discarded`, default `UnderTesting` |
| screeningResult | String | no | |
| testedBy | String | no | |
| testDate | Date | no | |
| remarks | String | no | |
| history[] | Array | no | `{ type, at, note, status, byUser }`, `_id:false` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ unitCode: 1 }` unique
- `{ districtId: 1, bloodGroup: 1, status: 1, expiryDate: 1 }`
- `{ bloodGroup: 1, district: 1, status: 1 }`
- `{ status: 1, expiryDate: 1 }`
- `{ expiryDate: 1 }`

---

## 5. otps (`src/models/Otp.js` → `otps`, TTL 300s)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| purpose | String | YES | `donor \| request \| reset \| donation` |
| targetHash | String | YES | sha256(mobile/contact), indexed |
| codeHash | String | YES | sha256(OTP code) via `utils/otp.js#hashValue` |
| attempts | Number | no | default `0` |
| expiresAt | Date | YES | absolute expiry; Mongoose `expires:0` |
| consumed | Boolean | no | default `false` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ targetHash: 1, purpose: 1 }`
- TTL: `{ createdAt: 1 }` expireAfterSeconds 300
- TTL: `{ expiresAt: 1 }` expireAfterSeconds 0

---

## 6. auditLogs (`src/models/AuditLog.js` → `auditlogs`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| actorId | String | no | staffId / `_id` performing action |
| action | String | no | e.g. `donor.create`, `request.approve` |
| entity | String | no | e.g. `donor`, `request`, `unit` |
| entityId | String | no | e.g. `donorId` / `requestId` / `unitCode` |
| ip | String | no | request IP |
| userAgent | String | no | |
| meta | Mixed | no | default `{}` |
| at | Date | no | default `Date.now`, indexed, TTL 180d |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ at: 1 }` TTL 180 days
- `{ actorId: 1, at: -1 }`
- `{ entity: 1, entityId: 1, at: -1 }`

---

## 7. donations (`src/models/Donation.js` → `donations`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| donationId | String | YES | unique, `DON-XXXXXX` |
| donorName | String | YES | `trim:true`, `minlength:3` |
| bloodGroup | String | YES | blood groups enum |
| mobile | String | YES | `/^[6-9]\d{9}$/` |
| contactVerified | Boolean | no | default `false` |
| districtId | String | YES | `trim:true`, `lowercase:true` |
| district | String | no | `trim:true` (display) |
| city | String | no | `trim:true` |
| pincode | String | no | `trim:true` |
| address | String | no | `trim:true` |
| availableDate | Date | YES | |
| preferredTime | String | no | `trim:true` |
| hospitalId | String | no | owning hospital (`Hospital._id`) |
| campId | String | no | `trim:true` |
| notes | String | no | `trim:true` |
| status | String | no | `pending \| approved \| completed \| cancelled`, default `pending` |
| donor | ObjectId | no | ref `Donor` (optional) |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ donationId: 1 }` unique
- `{ districtId: 1, bloodGroup: 1, status: 1 }`
- `{ mobile: 1, createdAt: -1 }`
- `{ hospitalId: 1, createdAt: -1 }`
- `{ donor: 1, createdAt: -1 }`

---

## 8. hospitals (`src/models/Hospital.js` → `hospitals`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| hospitalName | String | YES | `trim:true`, `minlength:2` |
| registrationNumber | String | YES | unique, `trim:true` |
| hospitalId | String | no | `trim:true` |
| hospitalType | String | no | `Government \| Private \| Trust \| Other`, default `Private` |
| email | String | YES | unique, `lowercase:true`, `trim:true` |
| phone | String | no | `/^\d{10}$/` |
| emergencyContact | String | no | `trim:true` |
| district | String | no | `trim:true` (display) |
| districtId | String | no | `trim:true`, `lowercase:true`, default `''` |
| address | String | YES | `trim:true`, `minlength:5` |
| pincode | String | no | `trim:true` |
| website | String | no | `trim:true` |
| officerName | String | no | `trim:true` |
| officerDesignation | String | no | `trim:true` |
| officerContact | String | no | `trim:true` |
| logo | String | no | data URL, default `''` |
| passwordHash | String | YES | `select:false` |
| refreshTokens[] | Array | no | `{ tokenHash, expiresAt }` |
| active | Boolean | no | default `true` |
| deletedAt | Date | no | soft delete |
| deletedBy | String | no | |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ registrationNumber: 1 }` unique
- `{ email: 1 }` unique
- `{ districtId: 1 }`
- `{ districtId: 1, active: 1 }`
- `{ createdAt: -1 }`

---

## 9. bloodbanks (`src/models/BloodBank.js` → `bloodbanks`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| bankId | String | YES | unique, `uppercase:true`, `trim:true` |
| name | String | YES | `trim:true`, `minlength:2` |
| district | String | no | `trim:true` |
| districtId | String | no | `trim:true`, `lowercase:true`, default `''` |
| contact | String | no | `trim:true` |
| address | String | no | `trim:true` |
| status | String | no | `Active \| Inactive`, default `Active` |
| deletedAt | Date | no | soft delete |
| deletedBy | String | no | |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ bankId: 1 }` unique
- `{ districtId: 1 }`

---

## 10. notifications (`src/models/Notification.js` → `notifications`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| notificationId | String | YES | unique, `trim:true` |
| audience | String | no | `district \| donor \| hospital`, default `district`, indexed |
| recipientId | String | no | donor/hospital `_id`, indexed |
| districtId | String | no | `trim:true`, `lowercase:true`, default `''`, indexed |
| type | String | YES | `request \| donation \| stock \| testing \| expiry \| message \| system`, default `system` |
| title | String | YES | `trim:true` |
| body | String | no | `trim:true`, default `''` |
| link | String | no | `trim:true`, default `''` |
| read | Boolean | no | default `false` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ districtId: 1, read: 1, createdAt: -1 }`
- `{ audience: 1, recipientId: 1, read: 1, createdAt: -1 }`
- TTL: `{ createdAt: 1 }` expireAfterSeconds 7776000 (90 days) for read

---

## 11. messages (`src/models/Message.js` → `messages`)

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| messageId | String | YES | unique, `trim:true` |
| fromId | String | no | `trim:true` |
| fromName | String | no | `trim:true` |
| fromRole | String | YES | `DistrictAdmin \| SuperAdmin` |
| fromDistrictId | String | no | `trim:true`, `lowercase:true`, default `''` |
| toRole | String | YES | default `SuperAdmin` |
| subject | String | YES | `trim:true` |
| body | String | YES | `trim:true` |
| reply | String | no | `trim:true`, default `''` |
| repliedBy | String | no | `trim:true`, default `''` |
| repliedAt | Date | no | |
| status | String | no | `unread \| read \| replied`, default `unread` |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ fromDistrictId: 1, status: 1, createdAt: -1 }`
- `{ fromId: 1, createdAt: -1 }`

---

## 12. districts (new) → `districts`

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| code | String | YES | unique, lowercase slug |
| name | String | YES | display name |
| state | String | no | |
| region | String | no | |
| createdAt / updatedAt | Date | auto | `timestamps:true` |

Indexes:
- `{ code: 1 }` unique
- `{ state: 1 }`

---

## 13. inventorySummaries (new, materialized) → `inventorysummaries`

| Field | Type | Required | Enum / Notes |
|---|---|---|---|
| districtId | String | YES | |
| bloodGroup | String | YES | blood groups enum |
| component | String | YES | unit components enum |
| total | Number | no | default 0 |
| available | Number | no | default 0 |
| updatedAt | Date | auto | |

Indexes:
- `{ districtId: 1, bloodGroup: 1, component: 1 }` unique

---

## 14. Soft delete & archival

- Donors, Hospitals, BloodBanks, Users support soft delete via `deletedAt`/`deletedBy`.
- Audit logs older than 180 days → `auditArchive`.
- Expired/discarded/used blood units older than 1 year → `unitArchive`.
- Read notifications older than 90 days → TTL auto-delete.
