// TEMP-DEMO-LOGIN: frontend-only demo session (no backend). Removal: delete this file + demo box in DonorLogin.jsx + 401 guard & local profile short-circuit in lib/api.js + boot-skip in DonorAuthContext.jsx + login.demo* keys in i18n/dictionaries/login.js + demo styles in DonorLogin.module.css.
export const DEMO_LOGIN_ENABLED = true;
export const DEMO_TOKEN = "demo-token";

// Server shape (matches toLocalDonor) so Profile/Donate pages render real data.
export const DEMO_DONOR = {
  donorId: "DON-DEMO-001",
  fullName: "Demo Donor",
  email: "demo.donor@demo.local",
  mobile: "9000000000",
  dob: "1995-04-12",
  gender: "Male",
  bloodGroup: "O+",
  district: "Chennai",
  districtId: "chennai",
  city: "Chennai",
  pincode: "600001",
  address: "12 Demo Street, Chennai",
  createdAt: "2026-01-01T00:00:00.000Z",
};

export function isDemoSession() {
  try {
    return localStorage.getItem("donorAccessToken") === DEMO_TOKEN;
  } catch {
    return false;
  }
}
