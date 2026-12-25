import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";

// ==========================================
// Firebase Config & Shared Constants
// ==========================================
export const firebaseConfig = {
    apiKey: "AIzaSyDWgV24AXGkGtU1EC3GA40JXYaHSAFI53c",
    authDomain: "esp32-firebase-40c8e.firebaseapp.com",
    databaseURL: "https://esp32-firebase-40c8e-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "esp32-firebase-40c8e",
    storageBucket: "esp32-firebase-40c8e.firebasestorage.app",
    messagingSenderId: "605742945011",
    appId: "1:605742945011:web:a863cd7c8c311515171d86",
    measurementId: "G-4JWK0KC2V3"
};

export const DEFAULT_AVATAR_SRC = "img/default-avatar.jpg";
export const QR_APPROVE_ENDPOINT = "https://unsworn-paragraph-appear.ngrok-free.dev/api/approve-qr-login";

export const FIRESTORE_COLLECTIONS = {
    users: "users"
};

export const RTDB_PATHS = {
    roles: "roles",
    relays: "relays",
    relayLogs: "relayLogs",
    qrLoginSessions: "qrLoginSessions",
    activeLoans: "activeLoans"
};

// ==========================================
// Singleton SDK Instances
// ==========================================
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);