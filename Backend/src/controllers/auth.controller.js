import jwt from 'jsonwebtoken';
import { asyncHandler } from '../middleware/asyncHandler.js';
import User from '../models/User.js';
import Otp from '../models/Otp.js';
import { comparePin, hashPin } from '../utils/passwords.js';
import {
  signAccess,
  signRefresh,
  setRefreshCookie,
  clearRefreshCookie,
} from '../utils/jwt.js';
import {
  hashValue,
  genOtp,
  verifyHash,
  isOnCooldown,
  otpExpiryDate,
} from '../utils/otp.js';
import { config } from '../config/env.js';
import { logAudit } from '../middleware/audit.js';
import { isStrongPassword, strongPasswordMessage } from '../schemas/auth.schema.js';
import { createQueue } from '../lib/queue.js';

// Staff PIN login is bcrypt(10) CPU-bound; smooth 1-lakh-login bursts through a
// bounded queue so the event loop stays responsive (503 on extreme overload).
const authQueue = createQueue({
  name: 'Auth Login',
  concurrency: config.queue.authConcurrency,
  maxWaitMs: config.queue.authMaxWaitMs,
});

// Namespaced OTP target so staff reset codes never collide with
// donor/request mobile OTPs that share the Otp collection.
function staffResetTarget(staffId) {
  return `staff:${String(staffId || '').trim().toUpperCase()}`;
}

const GENERIC_FORGOT_MESSAGE = 'If an account exists, an OTP has been sent';
const MAX_RESET_ATTEMPTS = 5;

const REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

function toSafeUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    staffId: user.staffId,
    name: user.name,
    role: user.role,
    designation: user.designation || null,
    email: user.email || '',
    phone: user.phone || '',
    districtId: user.districtId || '',
    active: user.active,
  };
}

function pruneExpiredTokens(user, max = 5) {
  const now = new Date();
  user.refreshTokens = (user.refreshTokens || []).filter(
    (t) => t && t.expiresAt && new Date(t.expiresAt) > now
  );
  // Cap sessions: keep only the newest `max` tokens to avoid unbounded growth.
  if (user.refreshTokens.length >= max) {
    user.refreshTokens = user.refreshTokens.slice(-(max - 1));
  }
}

/**
 * POST /api/auth/login
 * Body: { staffId, pin }
 */
export const login = asyncHandler(async (req, res) => {
  const { staffId, pin } = req.body;
  const normalizedId = String(staffId || '').trim().toUpperCase();

  const user = await User.findOne({ staffId: normalizedId });
  if (!user || user.active === false) {
    return res.status(401).json({ message: 'Invalid staff ID or PIN' });
  }

  const ok = await authQueue.enqueue(() => comparePin(pin, user.pinHash));
  if (!ok) {
    return res.status(401).json({ message: 'Invalid staff ID or PIN' });
  }

  const accessToken = signAccess(user);
  const refreshToken = signRefresh(user);
  const tokenHash = hashValue(refreshToken);

  pruneExpiredTokens(user);
  user.refreshTokens.push({
    tokenHash,
    expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
  });
  // Atomic $push avoids optimistic-concurrency (VersionError) when the same
  // staff logs in concurrently across workers/requests.
  await User.findOneAndUpdate(
    { _id: user._id },
    { $push: { refreshTokens: { tokenHash, expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS) } } },
  );

  setRefreshCookie(res, refreshToken);
  logAudit(String(user._id), 'auth.login', 'User', String(user._id), req);

  return res.status(200).json({ user: toSafeUser(user), accessToken });
});

/**
 * POST /api/auth/refresh
 * Reads refreshToken cookie, rotates it, returns new access token.
 */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    return res.status(401).json({ message: 'Missing refresh token' });
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.refreshSecret);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired refresh token' });
  }

  const tokenHash = hashValue(token);
  const user = await User.findOne({
    _id: payload.id,
    'refreshTokens.tokenHash': tokenHash,
  });
  if (!user || user.active === false) {
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Invalid refresh token' });
  }

  // Rotate atomically to avoid concurrent-refresh races.
  const accessToken = signAccess(user);
  const nextRefresh = signRefresh(user);
  const nextHash = hashValue(nextRefresh);
  const now = new Date();
  const updated = await User.findOneAndUpdate(
    { _id: payload.id, 'refreshTokens.tokenHash': tokenHash },
    {
      $pull: { refreshTokens: { $or: [{ tokenHash }, { expiresAt: { $lte: now } }] } },
      $push: { refreshTokens: { tokenHash: nextHash, expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS) } },
    },
    { new: true }
  );
  if (!updated) {
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Invalid refresh token' });
  }

  setRefreshCookie(res, nextRefresh);
  return res.status(200).json({ user: toSafeUser(updated), accessToken });
});

/**
 * POST /api/auth/logout
 * Clears cookie + pulls the presented refresh token.
 */
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    try {
      const payload = jwt.verify(token, config.jwt.refreshSecret);
      await User.updateOne(
        { _id: payload.id },
        { $pull: { refreshTokens: { tokenHash: hashValue(token) } } }
      );
    } catch {
      // Token already invalid/expired — still clear the cookie below.
      // Best-effort pull by hash even without a valid payload.
      try {
        await User.updateMany(
          { 'refreshTokens.tokenHash': hashValue(token) },
          { $pull: { refreshTokens: { tokenHash: hashValue(token) } } }
        );
      } catch {
        // ignore
      }
    }
  }

  clearRefreshCookie(res);
  return res.status(200).json({ message: 'Logged out' });
});

/**
 * GET /api/auth/me
 */
export const me = asyncHandler(async (req, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const user = await User.findById(req.user.id).select('-pinHash -refreshTokens');
  if (!user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  return res.status(200).json({ user: toSafeUser(user) });
});

/**
 * POST /api/auth/forgot-password
 * Body: { staffId }
 * Secure: generic response (no user enumeration), hashed OTP, 60s cooldown,
 * 5-min TTL, 5 attempts. Code is logged in non-production only (OTP_PROVIDER=log).
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedId = String(req.body?.staffId || '').trim().toUpperCase();
  if (!normalizedId) {
    return res.status(400).json({ message: 'staffId is required' });
  }

  const user = await User.findOne({ staffId: normalizedId });
  // Generic response even when the account does not exist.
  if (!user || user.active === false) {
    return res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
  }

  const target = staffResetTarget(normalizedId);
  const targetHash = hashValue(target);
  const latest = await Otp.findOne({ targetHash, purpose: 'reset' }).sort({
    createdAt: -1,
  });
  if (
    latest &&
    !latest.consumed &&
    isOnCooldown(latest.createdAt, config.otp.cooldownSeconds)
  ) {
    return res.status(429).json({
      message: `Please wait ${config.otp.cooldownSeconds}s before requesting another OTP`,
    });
  }

  const code = genOtp();
  await Otp.create({
    purpose: 'reset',
    targetHash,
    codeHash: hashValue(code),
    attempts: 0,
    consumed: false,
    expiresAt: otpExpiryDate(config.otp.ttlMinutes),
  });

  if (config.env !== 'production') {
    console.log(`[OTP:reset] ${target} -> ${code}`);
  }

  logAudit(String(user._id), 'auth.forgot_password', 'User', String(user._id), req);
  return res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
});

/**
 * POST /api/auth/reset-password
 * Body: { staffId, code, newPin }
 * Verifies the reset OTP, sets a new PIN hash, revokes all refresh sessions.
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const normalizedId = String(req.body?.staffId || '').trim().toUpperCase();
  const code = String(req.body?.code || '').trim();
  const newPin = String(req.body?.newPin || '');
  if (!normalizedId || !code || !newPin) {
    return res.status(400).json({ message: 'staffId, code and newPin are required' });
  }
  if (!isStrongPassword(newPin)) {
    return res.status(400).json({ message: strongPasswordMessage() });
  }

  const user = await User.findOne({ staffId: normalizedId });
  if (!user || user.active === false) {
    // Generic to avoid confirming which IDs exist.
    return res.status(400).json({ message: 'Invalid or expired OTP' });
  }

  const targetHash = hashValue(staffResetTarget(normalizedId));
  const doc = await Otp.findOne({
    targetHash,
    purpose: 'reset',
    consumed: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!doc) {
    return res.status(400).json({ message: 'Invalid or expired OTP' });
  }
  if ((doc.attempts || 0) >= MAX_RESET_ATTEMPTS) {
    return res
      .status(429)
      .json({ message: 'Too many OTP attempts, request a new code' });
  }
  if (!verifyHash(code, doc.codeHash)) {
    await Otp.updateOne({ _id: doc._id }, { $inc: { attempts: 1 } });
    return res.status(400).json({ message: 'Invalid or expired OTP' });
  }

  doc.consumed = true;
  await doc.save();

  user.pinHash = await hashPin(newPin);
  // Revoke all sessions — a password change must log out other devices.
  user.refreshTokens = [];
  await user.save();

  logAudit(String(user._id), 'auth.reset_password', 'User', String(user._id), req);
  return res.status(200).json({ message: 'PIN reset successful. Please login again.' });
});

/**
 * PATCH /api/auth/profile (auth required)
 * Body: { name?, email?, phone? } — updates the caller's own User.
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const { name, email, phone } = req.body || {};

  if (name !== undefined) {
    const clean = String(name).trim();
    if (clean.length < 2) {
      return res
        .status(400)
        .json({ message: 'name must be at least 2 characters' });
    }
    user.name = clean;
  }
  if (email !== undefined) {
    const clean = String(email).trim().toLowerCase();
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return res.status(400).json({ message: 'Invalid email address' });
    }
    user.email = clean;
  }
  if (phone !== undefined) {
    const clean = String(phone).trim();
    if (clean && !/^\d{10}$/.test(clean)) {
      return res.status(400).json({ message: 'Phone must be 10 digits' });
    }
    user.phone = clean;
  }

  await user.save();
  logAudit(String(user._id), 'auth.profile_update', 'User', String(user._id), req);
  return res
    .status(200)
    .json({ message: 'Profile updated', user: toSafeUser(user) });
});

/**
 * POST /api/auth/change-password (auth required)
 * Body: { currentPin, newPin } — verifies the current PIN, sets the new
 * PIN hash and revokes all refresh sessions.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const currentPin = String(req.body?.currentPin || '');
  const newPin = String(req.body?.newPin || '');
  if (!currentPin || !newPin) {
    return res
      .status(400)
      .json({ message: 'currentPin and newPin are required' });
  }
  if (!isStrongPassword(newPin)) {
    return res.status(400).json({ message: strongPasswordMessage() });
  }

  const user = await User.findById(req.user?.id);
  if (!user || user.active === false) {
    return res.status(404).json({ message: 'User not found' });
  }

  const ok = await comparePin(currentPin, user.pinHash);
  if (!ok) {
    return res.status(401).json({ message: 'Current PIN is incorrect' });
  }

  user.pinHash = await hashPin(newPin);
  // Revoke all sessions — a password change must log out other devices.
  user.refreshTokens = [];
  await user.save();

  logAudit(
    String(user._id),
    'auth.change_password',
    'User',
    String(user._id),
    req
  );
  return res
    .status(200)
    .json({ message: 'PIN changed successfully. Please login again.' });
});

export default { login, refresh, logout, me, updateProfile, changePassword, forgotPassword, resetPassword };
