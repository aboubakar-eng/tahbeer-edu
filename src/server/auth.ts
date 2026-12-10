import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

import dotenv from 'dotenv';
dotenv.config({ quiet: true } as any);

export interface UserAccount {
  teacherId: string;
  username: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'teacher';
  isFrozen: boolean;
  loginAttempts: number;
  lastLogin: {
    timestamp: string;
    ip: string;
    location: string;
    userAgent: string;
  } | null;
  otp?: {
    code: string;
    expiresAt: string;
    pendingDevice?: {
      ip: string;
      location: string;
      deviceAndBrowser: string;
    } | null;
  } | null;
  isEmailVerified?: boolean;
  trustedDevices?: Array<{
    ip: string;
    location: string;
    deviceAndBrowser: string;
  }>;
  updatedAt?: string;
}

export function getStorageDirectory(): string {
  if (process.env.TAHBEER_DATA_DIR) {
    if (!fs.existsSync(process.env.TAHBEER_DATA_DIR)) {
      try { fs.mkdirSync(process.env.TAHBEER_DATA_DIR, { recursive: true }); } catch (e) {}
    }
    return process.env.TAHBEER_DATA_DIR;
  }
  if (process.env.APPDATA) {
    const p = path.join(process.env.APPDATA, 'Tahbeer', 'data');
    if (!fs.existsSync(p)) {
      try { fs.mkdirSync(p, { recursive: true }); } catch (e) {}
    }
    return p;
  }
  const fallback = path.join(process.cwd(), 'whatsapp_sessions');
  if (!fs.existsSync(fallback)) {
    try { fs.mkdirSync(fallback, { recursive: true }); } catch (e) {}
  }
  return fallback;
}

export function getAccountsDbFile(): string {
  return path.join(getStorageDirectory(), 'user_accounts.json');
}

// Security Controls: Force load JWT_SECRET from environment with strict diagnostic logging
export let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.warn('[Security Notice] JWT_SECRET is not defined in .env file. Using persisted server key.');
  const secretFile = path.join(getStorageDirectory(), 'jwt_secret.key');
  try {
    const dir = path.dirname(secretFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(secretFile)) {
      JWT_SECRET = fs.readFileSync(secretFile, 'utf8').trim();
      console.log('[Security Control] Loaded existing persisted JWT secret key from server storage.');
    } else {
      JWT_SECRET = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(secretFile, JWT_SECRET, 'utf8');
      console.log('[Security Control] Generated and preserved a secure, high-entropy JWT secret key.');
    }
  } catch (error) {
    console.error('[Security Control] Failed to load/save persistent JWT key. Using stable fallback.', error);
    JWT_SECRET = 'sms_management_permanent_jwt_secret_key_2026_quran_app';
  }
} else {
  console.log('[Security Control] Successfully established JWT_SECRET from environment configuration (.env).');
}

export const userAccounts = new Map<string, UserAccount>(); // username (lowercase) -> account
export const adminPendingSetup = new Map<string, { username: string; email: string; passwordHash: string; passwordPlain: string; otpCode: string; expiresAt: string; role?: string }>();

export function loadUserAccounts() {
  try {
    const accountsDbFile = getAccountsDbFile();
    const dir = path.dirname(accountsDbFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(accountsDbFile)) {
      const data = JSON.parse(fs.readFileSync(accountsDbFile, 'utf8'));
      userAccounts.clear();
      Object.entries(data).forEach(([username, acc]: [string, any]) => {
        userAccounts.set(username.toLowerCase(), acc);
      });
      console.log('[Auth DB] Loaded student-management accounts successfully.');
      
      // Auto upgrade admin email if it was set to admin@example.com from previous default
      const adminAcc = userAccounts.get('admin');
      if (adminAcc) {
        adminAcc.isEmailVerified = true;
      }
      if (adminAcc && (adminAcc.email === 'admin@example.com' || !adminAcc.email)) {
        adminAcc.email = 'aboubakarmahamat.h@gmail.com';
        adminAcc.passwordHash = bcrypt.hashSync('1234', 10);
        saveUserAccounts();
        console.log('[Auth DB] Upgraded default admin account to aboubakarmahamat.h@gmail.com.');
      }
    } else {
      // Seed default accounts
      userAccounts.clear();
      const defaultAccounts: UserAccount[] = [
        {
          teacherId: 'admin',
          username: 'admin',
          email: 'aboubakarmahamat.h@gmail.com',
          passwordHash: bcrypt.hashSync('1234', 10),
          role: 'admin',
          isFrozen: false,
          loginAttempts: 0,
          lastLogin: null,
          isEmailVerified: true,
          trustedDevices: []
        }
      ];
      defaultAccounts.forEach(acc => {
        userAccounts.set(acc.username.toLowerCase(), acc);
      });
      saveUserAccounts();
      console.log('[Auth DB] Seeded default credentials database.');
    }
  } catch (error) {
    console.error('[Auth DB] Error loading user database:', error);
  }
}

export function saveUserAccounts() {
  try {
    const accountsDbFile = getAccountsDbFile();
    const dir = path.dirname(accountsDbFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = Object.fromEntries(userAccounts);
    fs.writeFileSync(accountsDbFile, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('[Auth DB] Error saving user database:', error);
  }
}

// Automatically load on module load
loadUserAccounts();
