/* eslint-disable @typescript-eslint/no-explicit-any */
import admin from 'firebase-admin';

const getFirebasePrivateKey = (): string => {
  // Option 1: Base64-encoded key (recommended for Hostinger)
  const base64Key = process.env.FIREBASE_PRIVATE_KEY_BASE64;
  if (base64Key) {
    return Buffer.from(base64Key.trim(), 'base64').toString('utf8');
  }
  // Option 2: Raw key — strip all possible encoding artifacts
  const raw = process.env.FIREBASE_PRIVATE_KEY ?? '';
  return raw
    .replace(/&quot;/g, '')   // HTML-encoded quotes
    .replace(/^"|"$/g, '')    // surrounding double quotes
    .replace(/^'|'$/g, '')    // surrounding single quotes
    .replace(/\\n/g, '\n');  // literal \n to real newline
};

// Initialize Firebase Admin SDK
try {
  const privateKey = getFirebasePrivateKey();
  if (privateKey && privateKey.includes('BEGIN PRIVATE KEY')) {
    const firebaseCredentials = {
      type: 'service_account',
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
      private_key: privateKey,
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      client_id: process.env.FIREBASE_CLIENT_ID,
      auth_uri: process.env.FIREBASE_AUTH_URI ?? 'https://accounts.google.com/o/oauth2/auth',
      token_uri: process.env.FIREBASE_TOKEN_URI ?? 'https://oauth2.googleapis.com/token',
    };

    admin.initializeApp({
      credential: admin.credential.cert(firebaseCredentials as any),
    });

    console.log('Firebase Admin SDK initialized successfully');
  } else {
    console.warn('⚠️  [Firebase] FIREBASE_PRIVATE_KEY is not set or malformed. Firebase Admin features are disabled in development mode.');
  }
} catch (error) {
  console.error('Firebase Admin SDK initialization error:', error);
}

// Get messaging service safely
let messaging: admin.messaging.Messaging;
if (admin.apps.length > 0) {
  messaging = admin.messaging();
} else {
  messaging = new Proxy({} as admin.messaging.Messaging, {
    get: (_target, prop) => {
      return async () => {
        console.warn(`⚠️  [Firebase] Firebase Admin SDK is not initialized. Skipping messaging.${String(prop)}() call.`);
        return { successCount: 0, failureCount: 0, responses: [] };
      };
    },
  });
}

export { admin, messaging };
