// Import Firebase modules using version 13.2.0 uniformly
import { ref, get, update, push, serverTimestamp, onValue } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { collection, doc, getDoc, getDocs } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {
    auth,
    db,
    rtdb,
    FIRESTORE_COLLECTIONS,
    RTDB_PATHS
} from "./firebase-init.js";
import { applyTranslations, t } from "./i18n.js";
import { recordBorrowedLoan } from "./profile.js";

const LOCKER_COUNT = 66;
const DEFAULT_LOCKER_LIMIT = 10;
const EMPTY_LOCKER_IMAGE = "img/empty.webp";
const RELAYS_PATH = RTDB_PATHS.relays || "relays";
const RELAY_LOGS_PATH = RTDB_PATHS.relayLogs || "relayLogs";
const ACTIVE_LOANS_PATH = RTDB_PATHS.activeLoans || "activeLoans";

// UI Containers & References
const relayContainer = document.getElementById("relayContainer");
const logsRef = ref(rtdb, RELAY_LOGS_PATH);
const searchInput = document.getElementById("searchInput");

// Registry of card UI refreshers so languageChanged / activeLoans updates every card live
const cardRefreshers = [];
const borrowersByRelay = new Map();
const userNamesByUid = new Map();
let dashboardInitialized = false;
let activeLoansUnsub = null;
let lastLoansSnapshotVal = null;

// ==========================================
// 1. Helper Functions: Modals, Whitelist & Active Loans Index
// ==========================================
function parseWhitelistEmails(rawWhitelist) {
    if (typeof rawWhitelist !== "string") return [];
    return rawWhitelist
        .replace(/\\n/g, "\n")
        .split(/[\n,;]+/)
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);
}

function isCurrentUserWhitelisted(rawWhitelist) {
    const allowedEmails = parseWhitelistEmails(rawWhitelist);
    if (allowedEmails.length === 0) return true;

    const currentEmail = (auth.currentUser?.email || "").trim().toLowerCase();
    if (!currentEmail) return false;

    return allowedEmails.includes(currentEmail);
}

function showPermissionWarning(message) {
    const modal = document.getElementById("warningModal");
    const msgEl = document.getElementById("warningMessage") || modal?.querySelector("p");
    const okBtn = document.getElementById("warningOkBtn");

    if (!modal || !okBtn) {
        alert(message);
        return Promise.resolve();
    }

    if (msgEl) msgEl.textContent = message;
    modal.style.display = "flex";

    return new Promise((resolve) => {
        const cleanup = () => {
            modal.style.display = "none";
            okBtn.removeEventListener("click", handleOk);
            modal.removeEventListener("click", handleBackdrop);
        };

        const handleOk = () => {
            cleanup();
            resolve();
        };

        const handleBackdrop = (e) => {
            if (e.target === modal) handleOk();
        };

        okBtn.addEventListener("click", handleOk);
        modal.addEventListener("click", handleBackdrop);
    });
}

async function loadUserNamesIndex() {
    userNamesByUid.clear();
    try {
        const snap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.users));
        snap.forEach((docSnap) => {
            const data = docSnap.data() || {};
            const label = data.displayName || data.username || data.email;
            if (label) {
                userNamesByUid.set(docSnap.id, String(label).trim());
            }
        });
    } catch (err) {
        console.warn("Could not load users map for borrower names:", err);
    }
}

function rebuildBorrowersIndex(rootVal) {
    borrowersByRelay.clear();
    if (!rootVal || typeof rootVal !== "object") return;

    Object.entries(rootVal).forEach(([uid, userLoans]) => {
        if (!userLoans || typeof userLoans !== "object") return;
        Object.entries(userLoans).forEach(([relayKey, loan]) => {
            const qty = Number(loan?.quantity) || 0;
            if (qty <= 0) return;

            const resolvedName =
                loan?.borrowerName ||
                loan?.username ||
                userNamesByUid.get(uid) ||
                loan?.email ||
                uid;

            const list = borrowersByRelay.get(relayKey) || [];
            list.push({ uid, name: resolvedName, quantity: qty });
            borrowersByRelay.set(relayKey, list);
        });
    });
}

function stopWatchingActiveLoansForDashboard() {
    if (typeof activeLoansUnsub === "function") {
        activeLoansUnsub();
        activeLoansUnsub = null;
    }
}

function watchActiveLoansForDashboard() {
    stopWatchingActiveLoansForDashboard();

    loadUserNamesIndex().then(() => {
        if (lastLoansSnapshotVal !== null) {
            rebuildBorrowersIndex(lastLoansSnapshotVal);
            cardRefreshers.forEach((refreshFn) => refreshFn());
        }
    });

    activeLoansUnsub = onValue(
        ref(rtdb, ACTIVE_LOANS_PATH),
        (snapshot) => {
            lastLoansSnapshotVal = snapshot.exists() ? snapshot.val() : null;
            rebuildBorrowersIndex(lastLoansSnapshotVal);
            cardRefreshers.forEach((refreshFn) => refreshFn());
        },
        (error) => {
            console.error("Failed to watch activeLoans on dashboard:", error);
        }
    );
}

function showConfirmModal(message, imageUrl, maxAllowedQty) {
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

        if (msgEl) msgEl.textContent = message;

        if (imgEl) {
            imgEl.src = imageUrl ? imageUrl : EMPTY_LOCKER_IMAGE;
            imgEl.onerror = () => {
                imgEl.onerror = null;
                imgEl.src = EMPTY_LOCKER_IMAGE;
            };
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

        if (yesBtn) yesBtn.textContent = t("yesBtn", "Yes");
        if (noBtn) noBtn.textContent = t("cancelBtn", "Cancel");

        modal.style.display = "flex";

        const cleanup = () => {
            modal.style.display = "none";
            yesBtn?.removeEventListener("click", handleYes);
            noBtn?.removeEventListener("click", handleNo);
            modal.removeEventListener("click", handleBackdrop);
        };

        const handleYes = () => {
            const enteredQty = inputEl ? parseInt(inputEl.value, 10) : 1;
            cleanup();
            resolve({ confirmed: true, quantity: Number.isNaN(enteredQty) || enteredQty < 1 ? 1 : enteredQty });
        };

        const handleNo = () => {
            cleanup();
            resolve({ confirmed: false, quantity: 0 });
        };

        const handleBackdrop = (e) => {
            if (e.target === modal) handleNo();
        };

        yesBtn?.addEventListener("click", handleYes);
        noBtn?.addEventListener("click", handleNo);
        modal.addEventListener("click", handleBackdrop);
    });
}

function showDetailModal({ title, imageUrl, quantityText, specsText, whitelistText, borrowers }) {
    return new Promise((resolve) => {
        const modal = document.getElementById("detailModal");
        const titleEl = document.getElementById("detailModalTitle");
        const imgEl = document.getElementById("detailModalImg");
        const qtyEl = document.getElementById("detailModalQuantity");
        const inUseEl = document.getElementById("detailModalInUse");
        const specsEl = document.getElementById("detailModalSpecs");
        const whitelistEl = document.getElementById("detailModalWhitelist");
        const okBtn = document.getElementById("detailModalOk");

        if (!modal) {
            resolve();
            return;
        }

        applyTranslations(modal);

        if (titleEl) titleEl.textContent = title;

        if (imgEl) {
            imgEl.src = imageUrl ? imageUrl : EMPTY_LOCKER_IMAGE;
            imgEl.onerror = () => {
                imgEl.onerror = null;
                imgEl.src = EMPTY_LOCKER_IMAGE;
            };
        }

        if (qtyEl) qtyEl.textContent = quantityText ?? "0";

        const inUseLine = Array.isArray(borrowers) && borrowers.length > 0
            ? borrowers.map((b) => `${b.name} (${b.quantity})`).join(", ")
            : t("noneInUse", "None");
        if (inUseEl) inUseEl.textContent = inUseLine;

        const cleanSpecs = typeof specsText === "string"
            ? specsText.replace(/\\n/g, "\n").trim()
            : "";
        if (specsEl) specsEl.textContent = cleanSpecs || "-";

        const cleanWhitelist = typeof whitelistText === "string"
            ? whitelistText.replace(/\\n/g, "\n").trim()
            : "";
        if (whitelistEl) {
            whitelistEl.textContent = cleanWhitelist || t("whitelistAllUsers", "All users (no restriction)");
        }

        if (okBtn) okBtn.textContent = t("okBtn", "OK");

        modal.style.display = "flex";

        const cleanup = () => {
            modal.style.display = "none";
            okBtn?.removeEventListener("click", handleOk);
            modal.removeEventListener("click", handleBackdrop);
        };

        const handleOk = () => {
            cleanup();
            resolve();
        };

        const handleBackdrop = (e) => {
            if (e.target === modal) handleOk();
        };

        okBtn?.addEventListener("click", handleOk);
        modal.addEventListener("click", handleBackdrop);
    });
}

// ==========================================
// 2. Initialize Locker Grid & Realtime Logic
// ==========================================
function initializeDashboard() {
    if (!relayContainer || dashboardInitialized) return;
    dashboardInitialized = true;

    watchActiveLoansForDashboard();

    relayContainer.innerHTML = "";
    cardRefreshers.length = 0;

    for (let i = 1; i <= LOCKER_COUNT; i++) {
        const relayKey = `relay${i}`;

        const card = document.createElement("div");
        card.className = "relay-card";
        card.innerHTML = `
            <img id="img-${i}" src="${EMPTY_LOCKER_IMAGE}" alt="Locker Item">
            <h3 id="name-title-${i}">Locker ${i}</h3>

            <p><span class="lbl-number">${t("number", "Number")}</span>: <span id="number-${i}">${i}</span></p>
            <p><span class="lbl-status">${t("status")}</span>: <span id="status-${i}">${t("offline")}</span></p>
            <div class="relay-buttons">
                <button id="borrow-btn-${i}" type="button" class="relay-btn relay-btn-borrow">${t("borrow")}</button>
                <button id="return-btn-${i}" type="button" class="relay-btn relay-btn-return">${t("return")}</button>
                <button id="detail-btn-${i}" type="button" class="relay-btn relay-btn-detail">${t("detail", "Detail")}</button>
            </div>
        `;
        relayContainer.appendChild(card);

        const lblNumber = card.querySelector(".lbl-number");
        const lblTurn = card.querySelector(".lbl-turn");
        const lblStatus = card.querySelector(".lbl-status");
        const nameTitle = document.getElementById(`name-title-${i}`);
        const numberSpan = document.getElementById(`number-${i}`);
        const turnSpan = document.getElementById(`turn-${i}`);
        const statusSpan = document.getElementById(`status-${i}`);
        const borrowBtn = document.getElementById(`borrow-btn-${i}`);
        const returnBtn = document.getElementById(`return-btn-${i}`);
        const detailBtn = document.getElementById(`detail-btn-${i}`);
        const imgElement = document.getElementById(`img-${i}`);
        const relayRef = ref(rtdb, `${RELAYS_PATH}/${relayKey}`);

        if (imgElement) {
            imgElement.addEventListener("error", () => {
                if (imgElement.getAttribute("src") !== EMPTY_LOCKER_IMAGE) {
                    imgElement.src = EMPTY_LOCKER_IMAGE;
                }
            });
        }

        let currentState = 0;
        let currentSensor = 0;
        let currentName = `Locker ${i}`;
        let currentInfo = "";
        let currentWhitelist = "";
        let currentImageUrl = "";
        let currentQuantity = 0;
        let currentLimit = DEFAULT_LOCKER_LIMIT;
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
        }

        function formatStatusLabel(statusCode) {
            if (statusCode === "INACTIVE") return t("inactive");
            if (statusCode === "READY") return t("ready");
            if (statusCode === "EMPTY") return t("empty");
            return statusCode;
        }

        function updateUIElements() {
            if (lblNumber) lblNumber.textContent = t("number", "Number");
            if (lblTurn) lblTurn.textContent = t("turn");
            if (lblStatus) lblStatus.textContent = t("status");
            if (borrowBtn) borrowBtn.textContent = t("borrow");
            if (returnBtn) returnBtn.textContent = t("return");
            if (detailBtn) detailBtn.textContent = t("detail", "Detail");

            if (numberSpan) numberSpan.textContent = String(i);
            if (nameTitle) nameTitle.textContent = currentName;
            if (imgElement) imgElement.src = currentImageUrl ? currentImageUrl : EMPTY_LOCKER_IMAGE;

            if (isOffline) {
                if (turnSpan) { turnSpan.textContent = t("offline"); turnSpan.className = ""; }
                if (statusSpan) { statusSpan.textContent = t("offline"); statusSpan.className = ""; }
                setButtonState(borrowBtn, false);
                setButtonState(returnBtn, false);
                return;
            }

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
                currentSensor = snapshotVal.sensor !== undefined ? (Number(snapshotVal.sensor) === 1 ? 1 : 0) : 0;
                currentName = snapshotVal.name || `Locker ${i}`;
                currentInfo = typeof snapshotVal.info === "string" ? snapshotVal.info : "";
                currentWhitelist = typeof snapshotVal.whitelist === "string" ? snapshotVal.whitelist : "";
                currentImageUrl = snapshotVal.imageUrl || "";
                currentQuantity = snapshotVal.quantity !== undefined ? snapshotVal.quantity : 0;
                currentLimit = snapshotVal.limit !== undefined ? Math.max(1, parseInt(snapshotVal.limit, 10) || DEFAULT_LOCKER_LIMIT) : DEFAULT_LOCKER_LIMIT;
                currentStatus = resolveStatus(snapshotVal, currentQuantity);
                updateUIElements();
            } else if (snapshotVal !== null) {
                isOffline = false;
                currentState = snapshotVal;
                currentStatus = resolveStatus(null, currentQuantity);
                updateUIElements();
            } else {
                isOffline = true;
                currentSensor = 0;
                currentStatus = "INACTIVE";
                currentName = `Locker ${i}`;
                currentInfo = "";
                currentWhitelist = "";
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
                    const userDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.users, currentUser.uid));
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
                relayKey,
                state: newState,
                sensor: currentSensor,
                status: calculatedStatus,
                quantity: clampedQuantity,
                limit: currentLimit,
                username: username,
                timestamp: serverTimestamp()
            };

            const updatedRelayData = {
                state: newState,
                sensor: currentSensor,
                name: currentName,
                info: currentInfo,
                whitelist: currentWhitelist,
                status: calculatedStatus,
                imageUrl: currentImageUrl,
                quantity: clampedQuantity,
                limit: currentLimit
            };

            const writes = [
                update(relayRef, updatedRelayData),
                push(logsRef, logData)
            ];

            if (actionType === "BORROW" && currentUser?.uid) {
                const borrowedQty = Math.abs(qtyDelta);
                writes.push(
                    recordBorrowedLoan(currentUser.uid, {
                        relayKey,
                        lockerName: currentName,
                        imageUrl: currentImageUrl,
                        quantity: borrowedQty,
                        limit: currentLimit,
                        borrowerName: username
                    })
                );
            }

            return Promise.all(writes).catch((error) => {
                console.error(`Failed to update ${currentName}:`, error);
            });
        }

        // Borrow Button Event (Subtracts quantity & records active loan)
        borrowBtn.addEventListener("click", async () => {
            if (currentStatus === "INACTIVE") return;

            if (!isCurrentUserWhitelisted(currentWhitelist)) {
                await showPermissionWarning(
                    t("whitelistAccessDenied", "You do not have permission to use {locker}. Contact an admin to be whitelisted.")
                        .replace("{locker}", currentName)
                );
                return;
            }

            if (currentQuantity <= 0) {
                await showConfirmModal(
                    t("cannotBorrowEmpty", `Cannot borrow ${currentName}: Item quantity is 0 (EMPTY).`)
                        .replace("{locker}", currentName),
                    currentImageUrl,
                    1
                );
                return;
            }

            const modalResult = await showConfirmModal(
                t("promptBorrowQty", `Enter quantity to borrow from ${currentName} (Available: ${currentQuantity}):`)
                    .replace("{locker}", currentName)
                    .replace("{qty}", currentQuantity),
                currentImageUrl,
                currentQuantity
            );
            if (modalResult.confirmed) {
                const borrowQty = Math.min(modalResult.quantity, currentQuantity);
                const newQuantity = currentQuantity - borrowQty;
                await updateRelayState(1, newQuantity, "BORROW", -borrowQty);
            }
        });

        // Return Button Event (Adds quantity up to limit)
        returnBtn.addEventListener("click", async () => {
            if (currentStatus === "INACTIVE") return;

            if (!isCurrentUserWhitelisted(currentWhitelist)) {
                await showPermissionWarning(
                    t("whitelistAccessDenied", "You do not have permission to use {locker}. Contact an admin to be whitelisted.")
                        .replace("{locker}", currentName)
                );
                return;
            }

            const remainingSpace = currentLimit - currentQuantity;
            if (remainingSpace <= 0) {
                await showConfirmModal(
                    t("cannotReturnFull", `Cannot return to ${currentName}: Locker is full (${currentQuantity}/${currentLimit}).`)
                        .replace("{locker}", currentName)
                        .replace("{qty}", currentQuantity)
                        .replace("{limit}", currentLimit),
                    currentImageUrl,
                    1
                );
                return;
            }

            const modalResult = await showConfirmModal(
                t("promptReturnQty", `Enter quantity to return to ${currentName} (Max space: ${remainingSpace}):`)
                    .replace("{locker}", currentName)
                    .replace("{space}", remainingSpace),
                currentImageUrl,
                remainingSpace
            );
            if (modalResult.confirmed) {
                const returnQty = Math.min(modalResult.quantity, remainingSpace);
                const newQuantity = currentQuantity + returnQty;
                await updateRelayState(1, newQuantity, "RETURN", returnQty);
            }
        });

        // Detail Button Event (Shows image, name, quantity, in-use borrowers, specs, and whitelist)
        detailBtn?.addEventListener("click", async () => {
            await showDetailModal({
                title: currentName,
                imageUrl: currentImageUrl,
                quantityText: isOffline ? "0" : `${currentQuantity} / ${currentLimit}`,
                specsText: currentInfo,
                whitelistText: currentWhitelist,
                borrowers: borrowersByRelay.get(relayKey) || []
            });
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
                card.style.display = lockerName.includes(searchTerm) ? "block" : "none";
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

window.addEventListener("userLoggedOut", () => {
    stopWatchingActiveLoansForDashboard();
    borrowersByRelay.clear();
    lastLoansSnapshotVal = null;
});

if (auth.currentUser) {
    initializeDashboard();
}

window.addEventListener("userAuthenticated", () => {
    initializeDashboard();
});