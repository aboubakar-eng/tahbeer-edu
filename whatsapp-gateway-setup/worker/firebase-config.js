const admin = require('firebase-admin');
const path = require('path');
require('dotenv').config();

// جلب مسار ملف المفتاح الخاص بفايربيس
const serviceAccountPath = path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './serviceAccountKey.json');

try {
  const serviceAccount = require(serviceAccountPath);
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  
  console.log('✅ Connected to Firebase successfully.');
} catch (error) {
  console.error('❌ Failed to load Firebase Service Account. Please ensure serviceAccountKey.json exists.');
  process.exit(1);
}

const db = admin.firestore();
module.exports = { db, admin };
