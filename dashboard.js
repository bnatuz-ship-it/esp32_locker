// Import Firebase modules using version 13.2.0 uniformly
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getDatabase, ref, get, set, push, serverTimestamp, onValue } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { t } from "./i18n.js";

// Your project's Firebase configuration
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

// Initialize Firebase services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const firestore = getFirestore(app);

// UI Containers & References
const relayContainer = document.getElementById("relayContainer");
const logsRef = ref(db, "relayLogs");
const searchInput = document.getElementById("searchInput");

// Registry of card UI refreshers so languageChanged updates every card live
const cardRefreshers = [];
let dashboardInitialized = false;

// ==========================================
// 1. Helper Function: Custom Confirmation Modal
// ==========================================
function ensureModalInfoElement(modal) {
    let infoEl = document.getElementById("modalLockerInfo");
    if (!infoEl) {
        infoEl = document.createElement("p");
        infoEl.id = "modalLockerInfo";
        infoEl.className = "modal-locker-info";
        infoEl.style.whiteSpace = "pre-line";
        infoEl.style.margin = "8px 0 0";
        infoEl.style.fontSize = "0.9rem";
        infoEl.style.textAlign = "left";

        const bodyContent = modal.querySelector(".modal-body-content");
        const buttonsEl = modal.querySelector(".modal-buttons");
        if (bodyContent) {
            bodyContent.insertAdjacentElement("afterend", infoEl);
        } else if (buttonsEl) {
            buttonsEl.insertAdjacentElement("beforebegin", infoEl);
        } else {
            modal.querySelector(".modal-content")?.appendChild(infoEl);
        }
    }
    return infoEl;
}

function showConfirmModal(message, imageUrl, maxAllowedQty, infoText = "") {
    return new Promise((resolve) => {
        const modal = document.getElementById("customModal");
        const msgEl = document.getElementById("modalMessage");
        const imgEl = document.getElementById("modalLockerImg");
        const inputEl = document.getElementById("modalQuantityInput");
        const yesBtn = document.getElementById("modalYes");
        const noBtn = document.getElementById("modalNo");

        if (!modal) {
            resolve({ confirmed: false, quantity: 1 });
            return;
        }

        const infoEl = ensureModalInfoElement(modal);
        msgEl.textContent = message;

        if (imgEl) {
            imgEl.src = imageUrl ? imageUrl : "empty.webp";
        }

        if (infoEl) {
            const formattedInfo = typeof infoText === "string"
                ? infoText.replace(/\\n/g, "\n").trim()
                : "";
            infoEl.textContent = formattedInfo;
            infoEl.style.display = formattedInfo ? "block" : "none";
        }

        if (inputEl) {
            inputEl.value = 1;
            inputEl.min = 1;
            if (maxAllowedQty !== undefined && maxAllowedQty >= 1) {
                inputEl.max = maxAllowedQty;
            } else {
                inputEl.removeAttribute("max");
            }
        }

        modal.style.display = "flex";

        const handleYes = () => {
            modal.style.display = "none";
            const enteredQty = inputEl ? parseInt(inputEl.value) : 1;
            cleanup();
            resolve({ confirmed: true, quantity: isNaN(enteredQty) || enteredQty < 1 ? 1 : enteredQty });
        };

        const handleNo = () => {
            modal.style.display = "none";
            cleanup();
            resolve({ confirmed: false, quantity: 0 });
        };

        const cleanup = () => {
            yesBtn.removeEventListener("click", handleYes);
            noBtn.removeEventListener("click", handleNo);
        };

        yesBtn.addEventListener("click", handleYes);
        noBtn.addEventListener("click", handleNo);
    });
}

// ==========================================
// 2. Initialize Locker Grid & Realtime Logic
//             <p><span class="lbl-turn">${t("turn")}</span>: <span id="turn-${i}">${t("offline")}</span></p>
// ==========================================
function initializeDashboard() {
    if (!relayContainer || dashboardInitialized) return;
    dashboardInitialized = true;

    relayContainer.innerHTML = "";
    cardRefreshers.length = 0;

    for (let i = 1; i <= 66; i++) {
        const relayKey = `relay${i}`;

        const card = document.createElement("div");
        card.className = "relay-card";
        card.innerHTML = `
            <img id="img-${i}" src="empty.webp" alt="Locker Item">
            <h3 id="name-title-${i}">Locker ${i}</h3>

            <p><span class="lbl-status">${t("status")}</span>: <span id="status-${i}">${t("offline")}</span></p>
            <p><span class="lbl-qty">${t("quantity")}</span>: <span id="quantity-${i}">0</span></p>
            <div class="relay-buttons" style="display: flex; gap: 8px; justify-content: center; margin-top: 10px;">
                <button id="borrow-btn-${i}" style="background-color: #27ae60; color: white; border: none; padding: 8px 14px; border-radius: 4px; cursor: pointer; font-weight: bold;">${t("borrow")}</button>
                <button id="return-btn-${i}" style="background-color: #e74c3c; color: white; border: none; padding: 8px 14px; border-radius: 4px; cursor: pointer; font-weight: bold;">${t("return")}</button>
            </div>
        `;
        relayContainer.appendChild(card);

        const lblTurn = card.querySelector(".lbl-turn");
        const lblStatus = card.querySelector(".lbl-status");
        const lblQty = card.querySelector(".lbl-qty");
        const nameTitle = document.getElementById(`name-title-${i}`);
        const turnSpan = document.getElementById(`turn-${i}`);
        const statusSpan = document.getElementById(`status-${i}`);
        const quantitySpan = document.getElementById(`quantity-${i}`);
        const borrowBtn = document.getElementById(`borrow-btn-${i}`);
        const returnBtn = document.getElementById(`return-btn-${i}`);
        const imgElement = document.getElementById(`img-${i}`);
        const relayRef = ref(db, `relays/${relayKey}`);

        let currentState = 0;
        let currentName = `Locker ${i}`;
        let currentInfo = "";
        let currentImageUrl = "";
        let currentQuantity = 0;
        let currentLimit = 10;
        let currentStatus = "EMPTY";
        let isOffline = false;

        function resolveStatus(valObj, qty) {
            if (valObj && typeof valObj.status === "string" && valObj.status.trim().toUpperCase() === "INACTIVE") {
                return "INACTIVE";
            }
            return qty > 0 ? "READY" : "EMPTY";
        }

        function setButtonState(btn, enabled) {
            if (!btn) return;
            btn.disabled = !enabled;
            btn.style.opacity = enabled ? "1" : "0.5";
            btn.style.cursor = enabled ? "pointer" : "not-allowed";
        }

        function formatStatusLabel(statusCode) {
            if (statusCode === "INACTIVE") return t("inactive");
            if (statusCode === "READY") return t("ready");
            if (statusCode === "EMPTY") return t("empty");
            return statusCode;
        }

        function updateUIElements() {
            if (lblTurn) lblTurn.textContent = t("turn");
            if (lblStatus) lblStatus.textContent = t("status");
            if (lblQty) lblQty.textContent = t("quantity");
            if (borrowBtn) borrowBtn.textContent = t("borrow");
            if (returnBtn) returnBtn.textContent = t("return");

            if (nameTitle) nameTitle.textContent = currentName;
            if (imgElement) imgElement.src = currentImageUrl ? currentImageUrl : "empty.webp";

            if (isOffline) {
                if (turnSpan) { turnSpan.textContent = t("offline"); turnSpan.className = ""; }
                if (statusSpan) { statusSpan.textContent = t("offline"); statusSpan.className = ""; }
                if (quantitySpan) quantitySpan.textContent = "0";
                setButtonState(borrowBtn, false);
                setButtonState(returnBtn, false);
                return;
            }

            if (quantitySpan) quantitySpan.textContent = `${currentQuantity} / ${currentLimit}`;

            if (turnSpan) {
                turnSpan.textContent = currentState === 1 ? t("onState") : t("offState");
                turnSpan.className = currentState === 1 ? "status-on" : "status-off";
            }

            if (statusSpan) {
                statusSpan.textContent = formatStatusLabel(currentStatus);
                statusSpan.className = currentStatus === "READY" ? "status-on" : "status-off";
            }

            const isInactive = currentStatus === "INACTIVE";
            const canBorrow = !isInactive && currentQuantity > 0;
            const canReturn = !isInactive && currentQuantity < currentLimit;

            setButtonState(borrowBtn, canBorrow);
            setButtonState(returnBtn, canReturn);
        }

        cardRefreshers.push(updateUIElements);

        function applySnapshotValue(snapshotVal) {
            if (snapshotVal !== null && typeof snapshotVal === "object") {
                isOffline = false;
                currentState = snapshotVal.state !== undefined ? snapshotVal.state : 0;
                currentName = snapshotVal.name || `Locker ${i}`;
                currentInfo = typeof snapshotVal.info === "string" ? snapshotVal.info : "";
                currentImageUrl = snapshotVal.imageUrl || "";
                currentQuantity = snapshotVal.quantity !== undefined ? snapshotVal.quantity : 0;
                currentLimit = snapshotVal.limit !== undefined ? Math.max(1, parseInt(snapshotVal.limit) || 10) : 10;
                currentStatus = resolveStatus(snapshotVal, currentQuantity);
                updateUIElements();
            } else if (snapshotVal !== null) {
                isOffline = false;
                currentState = snapshotVal;
                currentStatus = resolveStatus(null, currentQuantity);
                updateUIElements();
            } else {
                isOffline = true;
                currentStatus = "INACTIVE";
                currentName = `Locker ${i}`;
                currentInfo = "";
                updateUIElements();
            }
        }

        // Fetch initial data once
        get(relayRef).then((snapshot) => {
            if (snapshot.exists()) {
                applySnapshotValue(snapshot.val());
            }
        });

        // Listen for real-time changes from Firebase
        onValue(relayRef, (snapshot) => {
            applySnapshotValue(snapshot.val());
        });

        // Helper function to execute state changes, quantity updates, and structured activity logs
        async function updateRelayState(newState, updatedQuantity, actionType, qtyDelta) {
            const currentUser = auth.currentUser;
            let username = "Anonymous";

            if (currentUser) {
                try {
                    const userDoc = await getDoc(doc(firestore, "users", currentUser.uid));
                    if (userDoc.exists()) {
                        username = userDoc.data().displayName || currentUser.email;
                    } else {
                        username = currentUser.email;
                    }
                } catch (err) {
                    console.error("Error fetching username:", err);
                    username = currentUser.email || "Unknown User";
                }
            }

            const clampedQuantity = Math.min(Math.max(0, updatedQuantity), currentLimit);
            const calculatedStatus = currentStatus === "INACTIVE"
                ? "INACTIVE"
                : (clampedQuantity > 0 ? "READY" : "EMPTY");

            const logData = {
                action: actionType, // "BORROW" or "RETURN"
                delta: qtyDelta,    // Negative for borrow, positive for return
                relay: currentName,
                state: newState,
                status: calculatedStatus,
                quantity: clampedQuantity,
                limit: currentLimit,
                username: username,
                timestamp: serverTimestamp()
            };

            const updatedRelayData = {
                state: newState,
                name: currentName,
                info: currentInfo,
                status: calculatedStatus,
                imageUrl: currentImageUrl,
                quantity: clampedQuantity,
                limit: currentLimit
            };

            Promise.all([
                set(relayRef, updatedRelayData),
                push(logsRef, logData)
            ]).catch((error) => {
                console.error(`Failed to update ${currentName}:`, error);
            });
        }

        // Borrow Button Event (Subtracts quantity)
        borrowBtn.addEventListener("click", async () => {
            if (currentStatus === "INACTIVE") return;

            if (currentQuantity <= 0) {
                await showConfirmModal(
                    t("cannotBorrowEmpty", `Cannot borrow ${currentName}: Item quantity is 0 (EMPTY).`)
                        .replace("{locker}", currentName),
                    currentImageUrl,
                    1,
                    currentInfo
                );
                return;
            }

            const modalResult = await showConfirmModal(
                t("promptBorrowQty", `Enter quantity to borrow from ${currentName} (Available: ${currentQuantity}):`)
                    .replace("{locker}", currentName)
                    .replace("{qty}", currentQuantity),
                currentImageUrl,
                currentQuantity,
                currentInfo
            );
            if (modalResult.confirmed) {
                const borrowQty = Math.min(modalResult.quantity, currentQuantity);
                const newQuantity = currentQuantity - borrowQty;
                updateRelayState(1, newQuantity, "BORROW", -borrowQty);
            }
        });

        // Return Button Event (Adds quantity up to limit)
        returnBtn.addEventListener("click", async () => {
            if (currentStatus === "INACTIVE") return;

            const remainingSpace = currentLimit - currentQuantity;
            if (remainingSpace <= 0) {
                await showConfirmModal(
                    t("cannotReturnFull", `Cannot return to ${currentName}: Locker is full (${currentQuantity}/${currentLimit}).`)
                        .replace("{locker}", currentName)
                        .replace("{qty}", currentQuantity)
                        .replace("{limit}", currentLimit),
                    currentImageUrl,
                    1,
                    currentInfo
                );
                return;
            }

            const modalResult = await showConfirmModal(
                t("promptReturnQty", `Enter quantity to return to ${currentName} (Max space: ${remainingSpace}):`)
                    .replace("{locker}", currentName)
                    .replace("{space}", remainingSpace),
                currentImageUrl,
                remainingSpace,
                currentInfo
            );
            if (modalResult.confirmed) {
                const returnQty = Math.min(modalResult.quantity, remainingSpace);
                const newQuantity = currentQuantity + returnQty;
                updateRelayState(1, newQuantity, "RETURN", returnQty);
            }
        });
    }
}

// ==========================================
// 3. Search Filtering (Lockers)
// ==========================================
if (searchInput) {
    searchInput.addEventListener("input", (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();
        const cards = document.querySelectorAll(".relay-card");

        cards.forEach((card) => {
            const titleElement = card.querySelector("h3");
            if (titleElement) {
                const lockerName = titleElement.textContent.toLowerCase();
                if (lockerName.includes(searchTerm)) {
                    card.style.display = "block";
                } else {
                    card.style.display = "none";
                }
            }
        });
    });
}

// ==========================================
// 4. Language Change & Lifecycle Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    cardRefreshers.forEach((refreshFn) => refreshFn());
});

if (auth.currentUser) {
    initializeDashboard();
}

window.addEventListener("userAuthenticated", () => {
    initializeDashboard();
});