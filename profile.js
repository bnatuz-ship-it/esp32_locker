import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signOut,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithCustomToken
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {
    getDatabase,
    ref,
    set,
    onValue,
    remove
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";

const QR_APPROVE_ENDPOINT = "https://unsworn-paragraph-appear.ngrok-free.dev/api/approve-qr-login";

function getCurrentLang() {
    return (
        localStorage.getItem("appLanguage") ||
        localStorage.getItem("language") ||
        document.documentElement.lang ||
        "en"
    ).toLowerCase();
}

function tr(key, fallback) {
    const lang = getCurrentLang();
    const dict =
        window.TRANSLATIONS?.[lang] ||
        window.appTranslations?.[lang] ||
        window.translations?.[lang] ||
        window.i18n?.[lang];
    return (dict && dict[key]) || fallback;
}

const firebaseConfig = {
    apiKey: "AIzaSyDWgV24AXGkGtU1EC3GA40JXYaHSAFI53c",
    authDomain: "esp32-firebase-40c8e.firebaseapp.com",
    databaseURL: "https://esp32-firebase-40c8e-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "esp32-firebase-40c8e",
    storageBucket: "esp32-firebase-40c8e.firebasestorage.app",
    messagingSenderId: "605742945011",
    appId: "1:605742945011:web:a863cd7c8c311515171d86",
    measurementId: "G-4JWK0KC2V3"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const rtdb = getDatabase(app);

// Profile & Auth DOM Elements
const username = document.getElementById("username");
const email = document.getElementById("email");
const idnumber = document.getElementById("idnumber");
const position = document.getElementById("position");
const navProfileAvatar = document.getElementById("navProfileAvatar");
const profileAvatar = document.getElementById("profileAvatar");
const logoutBtn = document.getElementById("logout");

const loginModal = document.getElementById("loginModal");
const registerModal = document.getElementById("registerModal");
const showRegisterModalBtn = document.getElementById("showRegisterModal");
const showLoginModalBtn = document.getElementById("showLoginModal");

const loginForm = document.getElementById("loginForm");
const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");

const registerForm = document.getElementById("registerForm");
const regUsernameInput = document.getElementById("regUsername");
const regPhoneInput = document.getElementById("regPhone");
const regEmailInput = document.getElementById("regEmail");
const regPasswordInput = document.getElementById("regPassword");

// QR Code Login (Unauthenticated Device -> Shows QR)
const pcQrCodeEl = document.getElementById("pcQrCode");
const qrLoginStatusEl = document.getElementById("qrLoginStatus");
const refreshQrBtn = document.getElementById("refreshQrBtn");

// QR Code Scanner (Authenticated Phone -> Scans & Approves)
const openPhoneQrBtn = document.getElementById("openPhoneQrBtn");
const stopPhoneQrBtn = document.getElementById("stopPhoneQrBtn");
const phoneQrReaderEl = document.getElementById("phoneQrReader");

let activeSessionUnsub = null;
let phoneScanner = null;
let isPhoneScanning = false;

function refreshQrStatusText() {
    if (!qrLoginStatusEl) return;
    const current = qrLoginStatusEl.textContent.trim();
    if (
        current === "Waiting for scan..." ||
        current === "Đang chờ quét mã..." ||
        current === tr("qrWaiting", "Waiting for scan...")
    ) {
        qrLoginStatusEl.textContent = tr("qrWaiting", "Waiting for scan...");
    }
}

window.addEventListener("languageChanged", refreshQrStatusText);
window.addEventListener("storage", (e) => {
    if (e.key === "appLanguage" || e.key === "language" || e.key === "lang") {
        refreshQrStatusText();
    }
});

function applyProfileToUI(user, userData = {}) {
    if (loginModal) loginModal.style.display = "none";
    if (registerModal) registerModal.style.display = "none";

    if (username) username.textContent = userData.displayName || "N/A";
    if (email) email.textContent = userData.email || user.email || "N/A";
    if (idnumber) idnumber.textContent = userData.idnumber || "N/A";
    if (position) position.textContent = userData.position || "N/A";

    const userPhoto = userData.photoURL;
    const finalPhotoSrc = (userPhoto && userPhoto.trim() !== "") ? userPhoto : "default_user.jpg";

    if (navProfileAvatar) navProfileAvatar.src = finalPhotoSrc;
    if (profileAvatar) profileAvatar.src = finalPhotoSrc;

    window.dispatchEvent(new CustomEvent("userAuthenticated", {
        detail: { user, userData }
    }));
}

function generateSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return "qr_" + window.crypto.randomUUID().replace(/-/g, "");
    }
    return "qr_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 12);
}

function stopWatchingQrSession() {
    if (typeof activeSessionUnsub === "function") {
        activeSessionUnsub();
        activeSessionUnsub = null;
    }
}

async function createAndWatchPcQrSession() {
    if (!pcQrCodeEl || !window.QRCode) return;

    stopWatchingQrSession();
    pcQrCodeEl.innerHTML = "";

    const sessionId = generateSessionId();
    const expiresAt = Date.now() + 2 * 60 * 1000; // Expires in 2 minutes
    const sessionRef = ref(rtdb, `qrLoginSessions/${sessionId}`);

    try {
        await set(sessionRef, {
            status: "pending",
            createdAt: Date.now(),
            expiresAt
        });
    } catch (error) {
        console.error("Failed to create QR login session:", error);
        if (qrLoginStatusEl) qrLoginStatusEl.textContent = tr("qrInitFailed", "Unable to initialize QR session.");
        return;
    }

    new window.QRCode(pcQrCodeEl, {
        text: sessionId,
        width: 170,
        height: 170
    });

    if (qrLoginStatusEl) {
        qrLoginStatusEl.textContent = tr("qrWaiting", "Waiting for scan...");
    }

    activeSessionUnsub = onValue(sessionRef, async (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.val();

        if (Date.now() > (data.expiresAt || 0)) {
            stopWatchingQrSession();
            await remove(sessionRef).catch(() => {});
            if (qrLoginStatusEl) {
                qrLoginStatusEl.textContent = tr("qrExpired", "QR code expired. Click 'New QR Code'.");
            }
            return;
        }

        if (data.status === "approved") {
            stopWatchingQrSession();
            if (qrLoginStatusEl) {
                qrLoginStatusEl.textContent = tr("qrApprovedSigningIn", "Approved! Signing in...");
            }

            await remove(sessionRef).catch(() => {});

            window.dispatchEvent(new CustomEvent("qrDeviceApproved", {
                detail: {
                    customToken: data.customToken || "",
                    uid: data.uid || "",
                    email: data.email || "",
                    displayName: data.displayName || "",
                    idnumber: data.idnumber || "",
                    position: data.position || "",
                    photoURL: data.photoURL || ""
                }
            }));
        }
    });
}

// Sign in to Firebase Auth using customToken so auth.currentUser is real and persists across F5
window.addEventListener("qrDeviceApproved", async (event) => {
    const detail = event.detail || {};

    if (!detail.customToken) {
        console.warn("QR approved without customToken; backend custom token required for authenticated session.");
        if (qrLoginStatusEl) {
            qrLoginStatusEl.textContent = tr("qrSignInFailedAlert", "QR sign-in failed: ") + "Missing custom token.";
        }
        return;
    }

    try {
        await signInWithCustomToken(auth, detail.customToken);
        // onAuthStateChanged runs automatically with an authenticated Firebase user
    } catch (err) {
        console.error("Custom token sign-in failed:", err);
        alert(tr("qrSignInFailedAlert", "QR sign-in failed: ") + (err.message || err));
    }
});

async function stopPhoneQrScanner() {
    if (phoneScanner && isPhoneScanning) {
        try {
            await phoneScanner.stop();
            await phoneScanner.clear();
        } catch (err) {
            console.warn("Error stopping QR scanner:", err);
        }
    }
    isPhoneScanning = false;
    if (phoneQrReaderEl) phoneQrReaderEl.style.display = "none";
    if (openPhoneQrBtn) openPhoneQrBtn.style.display = "inline-block";
    if (stopPhoneQrBtn) stopPhoneQrBtn.style.display = "none";
}

async function approvePcSession(scannedSessionId) {
    const user = auth.currentUser;
    if (!user) {
        alert(tr("qrLoginFirstAlert", "Please log in on this device first."));
        return;
    }

    const sessionId = String(scannedSessionId || "").trim();
    if (!sessionId.startsWith("qr_")) {
        alert(tr("qrInvalidCodeAlert", "Invalid QR login code."));
        return;
    }

    try {
        const idToken = await user.getIdToken();
        const response = await fetch(QR_APPROVE_ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${idToken}`,
                "Bypass-Tunnel-Reminder": "true"
            },
            body: JSON.stringify({ sessionId })
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.customToken) {
            alert(tr("qrSignInFailedAlert", "QR sign-in failed: ") + (data.error || `HTTP ${response.status}`));
            return;
        }

        alert(tr("qrPairedSuccessAlert", "Device paired successfully!"));
    } catch (err) {
        console.error("Failed to approve QR session:", err);
        alert(tr("qrSignInFailedAlert", "QR sign-in failed: ") + (err.message || err));
    }
}

// Switch between Login and Register modals
if (showRegisterModalBtn && showLoginModalBtn) {
    showRegisterModalBtn.addEventListener("click", (e) => {
        e.preventDefault();
        stopWatchingQrSession();
        if (loginModal) loginModal.style.display = "none";
        if (registerModal) registerModal.style.display = "flex";
    });

    showLoginModalBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (registerModal) registerModal.style.display = "none";
        if (loginModal) loginModal.style.display = "flex";
        createAndWatchPcQrSession();
    });
}

if (refreshQrBtn) {
    refreshQrBtn.addEventListener("click", () => {
        createAndWatchPcQrSession();
    });
}

if (openPhoneQrBtn && phoneQrReaderEl && window.Html5Qrcode) {
    openPhoneQrBtn.addEventListener("click", async () => {
        if (isPhoneScanning) return;

        if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert(tr("qrHttpsRequiredAlert", "Camera requires HTTPS rather than plain HTTP."));
            return;
        }

        phoneQrReaderEl.style.display = "block";
        openPhoneQrBtn.style.display = "none";
        if (stopPhoneQrBtn) stopPhoneQrBtn.style.display = "inline-block";

        phoneScanner = phoneScanner || new window.Html5Qrcode("phoneQrReader");
        isPhoneScanning = true;

        try {
            await phoneScanner.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 220, height: 220 } },
                async (decodedText) => {
                    await stopPhoneQrScanner();
                    await approvePcSession(decodedText);
                },
                () => {}
            );
        } catch (err) {
            console.error("QR camera error details:", err);
            await stopPhoneQrScanner();
            const detail = typeof err === "string"
                ? err
                : (err && (err.message || err.name)) || JSON.stringify(err) || "Permission denied or camera unavailable";
            alert(tr("qrCameraStartFailedAlert", "Unable to start camera: ") + detail);
        }
    });
}

if (stopPhoneQrBtn) {
    stopPhoneQrBtn.addEventListener("click", () => {
        stopPhoneQrScanner();
    });
}

// Auth State Observer
onAuthStateChanged(auth, (user) => {
    if (user) {
        stopWatchingQrSession();

        const userDocRef = doc(db, "users", user.uid);
        getDoc(userDocRef)
            .then((docSnapshot) => {
                const userData = docSnapshot.exists() ? docSnapshot.data() : { email: user.email };
                applyProfileToUI(user, userData);
            })
            .catch((error) => {
                console.error("Error fetching user data:", error);
                applyProfileToUI(user, { email: user.email });
            });
    } else {
        stopPhoneQrScanner();
        if (registerModal) registerModal.style.display = "none";
        if (loginModal) {
            loginModal.style.display = "flex";
            createAndWatchPcQrSession();
        }
    }
});

// Email/Password Login
if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            await signInWithEmailAndPassword(auth, loginEmailInput.value.trim(), loginPasswordInput.value.trim());
        } catch (error) {
            alert(error.message);
        }
    });
}

// Registration
if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const nameVal = regUsernameInput.value.trim();
        const phoneVal = regPhoneInput.value.trim();
        const emailVal = regEmailInput.value.trim();
        const passVal = regPasswordInput.value.trim();

        const defaultPosition = "Staff";
        const generatedIdCode = "NV-" + Math.floor(1000 + Math.random() * 9000);
        const defaultPhoto = "default_user.jpg";

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, emailVal, passVal);
            const user = userCredential.user;

            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                email: user.email,
                displayName: nameVal,
                phone: phoneVal,
                idnumber: generatedIdCode,
                position: defaultPosition,
                photoURL: defaultPhoto
            });

            registerForm.reset();
            alert("Registration successful! Welcome to your dashboard.");
        } catch (error) {
            alert(error.message);
        }
    });
}

// Logout
if (logoutBtn) {
    logoutBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        await stopPhoneQrScanner();
        signOut(auth)
            .then(() => {
                window.location.reload();
            })
            .catch((error) => {
                alert(error.message);
            });
    });
}