import {
    onAuthStateChanged,
    signOut,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithCustomToken,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { ref, set, onValue, remove } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import {
    auth,
    db,
    rtdb,
    DEFAULT_AVATAR_SRC,
    QR_APPROVE_ENDPOINT,
    FIRESTORE_COLLECTIONS,
    RTDB_PATHS
} from "./firebase-init.js";
import { syncAvatars } from "./profile.js";

// ==========================================
// DOM References
// ==========================================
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

const pcQrCodeEl = document.getElementById("pcQrCode");
const qrLoginStatusEl = document.getElementById("qrLoginStatus");
const refreshQrBtn = document.getElementById("refreshQrBtn");

const openPhoneQrBtn = document.getElementById("openPhoneQrBtn");
const stopPhoneQrBtn = document.getElementById("stopPhoneQrBtn");
const phoneQrReaderEl = document.getElementById("phoneQrReader");

const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");

let activeSessionUnsub = null;
let phoneScanner = null;
let isPhoneScanning = false;

// ==========================================
// Helpers
// ==========================================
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

function notifyAuthenticated(user, userData = {}) {
    if (loginModal) loginModal.style.display = "none";
    if (registerModal) registerModal.style.display = "none";
    syncAvatars(userData.photoURL);
    window.dispatchEvent(new CustomEvent("userAuthenticated", { detail: { user, userData } }));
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

// ==========================================
// QR Pairing & Scanner
// ==========================================
async function createAndWatchPcQrSession() {
    if (!pcQrCodeEl || !window.QRCode) return;

    stopWatchingQrSession();
    pcQrCodeEl.innerHTML = "";

    const sessionId = generateSessionId();
    const expiresAt = Date.now() + 2 * 60 * 1000;
    const sessionRef = ref(rtdb, `${RTDB_PATHS.qrLoginSessions}/${sessionId}`);

    try {
        await set(sessionRef, { status: "pending", createdAt: Date.now(), expiresAt });
    } catch (error) {
        console.error("Failed to create QR login session:", error);
        if (qrLoginStatusEl) qrLoginStatusEl.textContent = tr("qrInitFailed", "Unable to initialize QR session.");
        return;
    }

    new window.QRCode(pcQrCodeEl, { text: sessionId, width: 170, height: 170 });
    if (qrLoginStatusEl) qrLoginStatusEl.textContent = tr("qrWaiting", "Waiting for scan...");

    activeSessionUnsub = onValue(sessionRef, async (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.val();

        if (Date.now() > (data.expiresAt || 0)) {
            stopWatchingQrSession();
            await remove(sessionRef).catch(() => {});
            if (qrLoginStatusEl) qrLoginStatusEl.textContent = tr("qrExpired", "QR code expired. Click 'New QR Code'.");
            return;
        }

        if (data.status === "approved") {
            stopWatchingQrSession();
            if (qrLoginStatusEl) qrLoginStatusEl.textContent = tr("qrApprovedSigningIn", "Approved! Signing in...");
            await remove(sessionRef).catch(() => {});
            window.dispatchEvent(new CustomEvent("qrDeviceApproved", { detail: data }));
        }
    });
}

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

// ==========================================
// Event Listeners & Auth Lifecycle
// ==========================================
window.addEventListener("languageChanged", refreshQrStatusText);
window.addEventListener("storage", (e) => {
    if (e.key === "appLanguage" || e.key === "language" || e.key === "lang") {
        refreshQrStatusText();
    }
});

window.addEventListener("qrDeviceApproved", async (event) => {
    const customToken = event.detail?.customToken || "";
    if (!customToken) {
        if (qrLoginStatusEl) {
            qrLoginStatusEl.textContent = tr("qrSignInFailedAlert", "QR sign-in failed: ") + "Missing custom token.";
        }
        return;
    }
    try {
        await signInWithCustomToken(auth, customToken);
    } catch (err) {
        console.error("Custom token sign-in failed:", err);
        alert(tr("qrSignInFailedAlert", "QR sign-in failed: ") + (err.message || err));
    }
});

showRegisterModalBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    stopWatchingQrSession();
    if (loginModal) loginModal.style.display = "none";
    if (registerModal) registerModal.style.display = "flex";
});

showLoginModalBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    if (registerModal) registerModal.style.display = "none";
    if (loginModal) loginModal.style.display = "flex";
    createAndWatchPcQrSession();
});

refreshQrBtn?.addEventListener("click", createAndWatchPcQrSession);

openPhoneQrBtn?.addEventListener("click", async () => {
    if (!phoneQrReaderEl || !window.Html5Qrcode || isPhoneScanning) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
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
            : (err?.message || err?.name) || JSON.stringify(err) || "Permission denied or camera unavailable";
        alert(tr("qrCameraStartFailedAlert", "Unable to start camera: ") + detail);
    }
});

stopPhoneQrBtn?.addEventListener("click", stopPhoneQrScanner);

onAuthStateChanged(auth, (user) => {
    if (!user) {
        stopPhoneQrScanner();
        syncAvatars("");
        window.dispatchEvent(new CustomEvent("userLoggedOut"));
        if (registerModal) registerModal.style.display = "none";
        if (loginModal) {
            loginModal.style.display = "flex";
            createAndWatchPcQrSession();
        }
        return;
    }

    stopWatchingQrSession();
    getDoc(doc(db, FIRESTORE_COLLECTIONS.users, user.uid))
        .then((snap) => notifyAuthenticated(user, snap.exists() ? snap.data() : { email: user.email }))
        .catch((error) => {
            console.error("Error fetching user data:", error);
            notifyAuthenticated(user, { email: user.email });
        });
});

loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        await signInWithEmailAndPassword(auth, loginEmailInput.value.trim(), loginPasswordInput.value.trim());
    } catch (error) {
        alert(error.message);
    }
});

registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameVal = regUsernameInput.value.trim();
    const phoneVal = regPhoneInput.value.trim();
    const emailVal = regEmailInput.value.trim();
    const passVal = regPasswordInput.value.trim();

    try {
        const { user } = await createUserWithEmailAndPassword(auth, emailVal, passVal);
        await setDoc(doc(db, FIRESTORE_COLLECTIONS.users, user.uid), {
            uid: user.uid,
            email: user.email,
            displayName: nameVal,
            phone: phoneVal,
            idnumber: "NV-" + Math.floor(1000 + Math.random() * 9000),
            position: "Staff",
            photoURL: DEFAULT_AVATAR_SRC
        });
        registerForm.reset();
        alert("Registration successful! Welcome to your dashboard.");
    } catch (error) {
        alert(error.message);
    }
});

forgotPasswordBtn?.addEventListener("click", async () => {
    const email = loginEmailInput?.value.trim() || "";
    if (!email) {
        alert(tr("enterEmailFirstAlert", "Please enter your email address first."));
        loginEmailInput?.focus();
        return;
    }

    forgotPasswordBtn.disabled = true;
    try {
        await sendPasswordResetEmail(auth, email);
        alert(
            tr("passwordResetSentAlert", "Password reset email sent to ") + email
        );
    } catch (error) {
        console.error("Password reset failed:", error);
        alert(error.message);
    } finally {
        forgotPasswordBtn.disabled = false;
    }
});

logoutBtn?.addEventListener("click", async (e) => {
    e.preventDefault();
    await stopPhoneQrScanner();
    signOut(auth)
        .then(() => window.location.reload())
        .catch((error) => alert(error.message));
});