import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { t } from "./i18n.js";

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
const db = getDatabase(app);

const activeStateToasts = new Map();  // relayKey -> { status: "waiting" | "opened", lockerName }
const activeSensorToasts = new Map(); // relayKey -> { lockerName }
const relayListeners = new Map();     // relayKey -> unsubscribe function

function getToastContainer() {
    return document.getElementById("espToastContainer");
}

function formatStateMessage(status, lockerName) {
    if (status === "waiting") {
        return t("waitingLockerOpen", "Please wait for {locker} to open...").replace("{locker}", lockerName);
    }
    return t("lockerOpenedSuccess", "{locker} successfully opened!").replace("{locker}", lockerName);
}

function renderStateToast(relayKey, status, lockerName) {
    const toastContainer = getToastContainer();
    if (!toastContainer) return;

    activeStateToasts.set(relayKey, { status, lockerName });

    let toastEl = document.getElementById(`esp-toast-${relayKey}`);
    if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = `esp-toast-${relayKey}`;
        toastEl.className = "esp-toast";
        toastEl.innerHTML = `
            <div class="esp-toast-icon"></div>
            <div class="esp-toast-message"></div>
            <button type="button" class="esp-toast-close" aria-label="Close">&times;</button>
        `;

        toastEl.querySelector(".esp-toast-close").addEventListener("click", () => {
            activeStateToasts.delete(relayKey);
            toastEl.remove();
        });

        toastContainer.appendChild(toastEl);
    }

    const iconEl = toastEl.querySelector(".esp-toast-icon");
    const msgEl = toastEl.querySelector(".esp-toast-message");
    const closeBtn = toastEl.querySelector(".esp-toast-close");

    msgEl.textContent = formatStateMessage(status, lockerName);

    if (status === "waiting") {
        toastEl.classList.remove("is-opened");
        iconEl.innerHTML = `<span class="esp-toast-spinner"></span>`;
        closeBtn.style.display = "none";
    } else {
        toastEl.classList.add("is-opened");
        iconEl.innerHTML = `<i class='uil uil-check-circle esp-toast-check'></i>`;
        closeBtn.style.display = "inline-block";
    }
}

function showSensorWarningToast(relayKey, lockerName) {
    const toastContainer = getToastContainer();
    if (!toastContainer) return;

    activeSensorToasts.set(relayKey, { lockerName });

    let toastEl = document.getElementById(`esp-sensor-toast-${relayKey}`);
    if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = `esp-sensor-toast-${relayKey}`;
        toastEl.className = "esp-toast is-sensor-warning";
        toastEl.innerHTML = `
            <div class="esp-toast-icon">
                <i class='uil uil-exclamation-circle esp-toast-warning-icon'></i>
            </div>
            <div class="esp-toast-body">
                <div class="esp-toast-title"></div>
                <div class="esp-toast-message"></div>
            </div>
        `;
        toastContainer.prepend(toastEl);
    }

    toastEl.querySelector(".esp-toast-title").textContent = t("doorNotClosedTitle", "Door Open Warning");
    toastEl.querySelector(".esp-toast-message").textContent = t(
        "doorNotClosedWarning",
        "{locker} is not closed properly! Please push the door firmly until it locks."
    ).replace("{locker}", lockerName);
}

function hideSensorWarningToast(relayKey) {
    activeSensorToasts.delete(relayKey);
    const toastEl = document.getElementById(`esp-sensor-toast-${relayKey}`);
    if (toastEl) {
        toastEl.remove();
    }
}

function clearRelayListeners() {
    relayListeners.forEach((unsubscribe) => {
        if (typeof unsubscribe === "function") unsubscribe();
    });
    relayListeners.clear();
}

function initEspStateWatchers() {
    if (!getToastContainer()) return;
    clearRelayListeners();

    for (let i = 1; i <= 11; i++) {
        const relayKey = `relay${i}`;
        const relayRef = ref(db, `relays/${relayKey}`);
        let prevState = null;

        const unsubscribe = onValue(
            relayRef,
            (snapshot) => {
                if (!snapshot.exists()) return;

                const val = snapshot.val();
                const currentState = Number(val.state) === 1 ? 1 : 0;
                const currentSensor = Number(val.sensor) === 1 ? 1 : 0;
                const lockerName = (val.name && String(val.name).trim()) || `Locker ${i}`;

                // 1. Relay activation state (0 -> 1 waiting, 1 -> 0 opened)
                if (currentState === 1) {
                    renderStateToast(relayKey, "waiting", lockerName);
                } else if (prevState === 1 && currentState === 0) {
                    renderStateToast(relayKey, "opened", lockerName);
                }
                prevState = currentState;

                // 2. Door lock sensor state (1 = door open warning, 0 = auto-close)
                if (currentSensor === 1) {
                    showSensorWarningToast(relayKey, lockerName);
                } else {
                    hideSensorWarningToast(relayKey);
                }
            },
            (error) => {
                console.error(`Error watching relays/${relayKey}:`, error);
            }
        );

        relayListeners.set(relayKey, unsubscribe);
    }
}

// Re-translate any visible toasts immediately when language changes
window.addEventListener("languageChanged", () => {
    activeStateToasts.forEach(({ status, lockerName }, relayKey) => {
        renderStateToast(relayKey, status, lockerName);
    });
    activeSensorToasts.forEach(({ lockerName }, relayKey) => {
        showSensorWarningToast(relayKey, lockerName);
    });
});

// Attach watchers as soon as DOM and auth state allow
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEspStateWatchers);
} else {
    initEspStateWatchers();
}

onAuthStateChanged(auth, (user) => {
    if (user) {
        initEspStateWatchers();
    } else {
        clearRelayListeners();
    }
});