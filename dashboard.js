// Import Firebase modules using version 13.2.0 uniformly
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getDatabase, ref, get, set, push, serverTimestamp, onValue, query, limitToLast } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { t, getCurrentLanguage } from "./i18n.js";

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
const logList = document.getElementById("logList");
const logsRef = ref(db, "relayLogs");
const searchInput = document.getElementById("searchInput");
const exportBtn = document.getElementById("exportBtn");

// Activity Log Filter State
let allRecentLogs = [];
let activeLogFilter = "ALL"; // "ALL" | "BORROW" | "RETURN"
let logSearchTerm = "";
let logsInitialized = false;

// Registry of card UI refreshers so languageChanged updates every card live
const cardRefreshers = [];

// ==========================================
// 1. Helper Function: Custom Confirmation Modal
// ==========================================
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

        msgEl.textContent = message;
        if (imgEl) {
            imgEl.src = imageUrl ? imageUrl : "empty.webp";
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
// ==========================================
function initializeDashboard() {
    if (!relayContainer) return;
    relayContainer.innerHTML = "";
    cardRefreshers.length = 0;

    for (let i = 1; i <= 11; i++) {
        const relayKey = `relay${i}`;

        const card = document.createElement("div");
        card.className = "relay-card";
        card.innerHTML = `
            <img id="img-${i}" src="empty.webp" alt="Locker Item">
            <h3 id="name-title-${i}">Locker ${i}</h3>
            <p><span class="lbl-turn">${t("turn")}</span>: <span id="turn-${i}">${t("offline")}</span></p>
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
        const relayRef = ref(db, relayKey);

        let currentState = 0;
        let currentName = `Locker ${i}`;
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
                updateRelayState(1, newQuantity, "RETURN", returnQty);
            }
        });
    }
}

// ==========================================
// 3. Activity Logs, Filtering & CSV Export
// ==========================================
function resolveLogAction(log) {
    if (log && typeof log.action === "string") {
        const normalized = log.action.trim().toUpperCase();
        if (normalized === "BORROW" || normalized === "RETURN") {
            return normalized;
        }
    }
    if (log && typeof log.delta === "number") {
        if (log.delta < 0) return "BORROW";
        if (log.delta > 0) return "RETURN";
    }
    return "OTHER";
}

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function matchesTimeQuery(timestamp, query) {
    if (!query) return true;
    if (!timestamp) return t("justNow", "Just now").toLowerCase().includes(query);

    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return false;

    const pad = (n) => String(n).padStart(2, "0");
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const year = date.getFullYear();
    const hours24 = pad(date.getHours());
    const minutes = pad(date.getMinutes());

    const searchableFormats = [
        date.toLocaleString().toLowerCase(),
        date.toLocaleDateString().toLowerCase(),
        `${month}/${day}`,
        `${day}/${month}`,
        `${month}/${day}/${year}`,
        `${day}/${month}/${year}`,
        `${year}-${month}-${day}`,
        `${hours24}:${minutes}`
    ];

    return searchableFormats.some((str) => str.includes(query));
}

function updateLogToolbarLabels() {
    const btnAll = document.querySelector('#logControlsBar .log-filter-btn[data-filter="ALL"]');
    const btnBorrow = document.querySelector('#logControlsBar .log-filter-btn[data-filter="BORROW"]');
    const btnReturn = document.querySelector('#logControlsBar .log-filter-btn[data-filter="RETURN"]');
    const logSearchInput = document.getElementById("logSearchInput");

    if (btnAll) {
        btnAll.innerHTML = `${t("allLogs")} (<span id="logCountAll">0</span>)`;
    }
    if (btnBorrow) {
        btnBorrow.innerHTML = `${t("borrowLogs")} (<span id="logCountBorrow">0</span>)`;
    }
    if (btnReturn) {
        btnReturn.innerHTML = `${t("returnLogs")} (<span id="logCountReturn">0</span>)`;
    }
    if (logSearchInput) {
        logSearchInput.placeholder = t("filterLogsPlaceholder");
    }

    updateLogFilterCounts();
}

function ensureLogFilterToolbar() {
    if (!logList || document.getElementById("logControlsBar")) return;

    const toolbar = document.createElement("div");
    toolbar.id = "logControlsBar";
    toolbar.className = "log-controls-bar";
    toolbar.innerHTML = `
        <div class="log-filter-tabs" role="group" aria-label="Filter activity logs">
            <button type="button" class="log-filter-btn active" data-filter="ALL">${t("allLogs")} (<span id="logCountAll">0</span>)</button>
            <button type="button" class="log-filter-btn" data-filter="BORROW">${t("borrowLogs")} (<span id="logCountBorrow">0</span>)</button>
            <button type="button" class="log-filter-btn" data-filter="RETURN">${t("returnLogs")} (<span id="logCountReturn">0</span>)</button>
        </div>
        <input type="text" id="logSearchInput" class="log-search-input" placeholder="${escapeHtml(t("filterLogsPlaceholder"))}">
    `;

    logList.parentNode.insertBefore(toolbar, logList);

    const filterButtons = toolbar.querySelectorAll(".log-filter-btn");
    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterButtons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            activeLogFilter = btn.dataset.filter || "ALL";
            renderFilteredLogs();
        });
    });

    const logSearchInput = document.getElementById("logSearchInput");
    if (logSearchInput) {
        logSearchInput.addEventListener("input", (e) => {
            logSearchTerm = e.target.value.toLowerCase().trim();
            renderFilteredLogs();
        });
    }
}

function updateLogFilterCounts() {
    const allCount = allRecentLogs.length;
    const borrowCount = allRecentLogs.filter((item) => resolveLogAction(item) === "BORROW").length;
    const returnCount = allRecentLogs.filter((item) => resolveLogAction(item) === "RETURN").length;

    const allEl = document.getElementById("logCountAll");
    const borrowEl = document.getElementById("logCountBorrow");
    const returnEl = document.getElementById("logCountReturn");

    if (allEl) allEl.textContent = allCount;
    if (borrowEl) borrowEl.textContent = borrowCount;
    if (returnEl) returnEl.textContent = returnCount;
}

function renderFilteredLogs() {
    if (!logList) return;
    logList.innerHTML = "";

    const locale = getCurrentLanguage() === "vi" ? "vi-VN" : undefined;

    const filtered = allRecentLogs.filter((log) => {
        const action = resolveLogAction(log);
        if (activeLogFilter !== "ALL" && action !== activeLogFilter) {
            return false;
        }
        if (logSearchTerm) {
            const textMatch = `${log.relay || ""} ${log.username || ""} ${action}`
                .toLowerCase()
                .includes(logSearchTerm);
            const timeMatch = matchesTimeQuery(log.timestamp, logSearchTerm);
            if (!textMatch && !timeMatch) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "log-empty-item";
        emptyItem.textContent = allRecentLogs.length === 0
            ? t("noLogsFound")
            : t("noMatchingLogs");
        logList.appendChild(emptyItem);
        return;
    }

    filtered.forEach((log) => {
        const action = resolveLogAction(log);
        const li = document.createElement("li");
        li.className = `log-item log-item-${action.toLowerCase()}`;

        const timeString = log.timestamp ? new Date(log.timestamp).toLocaleString(locale) : t("justNow");
        const lockerName = escapeHtml(log.relay || "Locker");
        const username = escapeHtml(log.username || "Anonymous");
        const qtyVal = log.quantity !== undefined ? log.quantity : 0;
        const limitSuffix = log.limit !== undefined ? ` / ${log.limit}` : "";

        let badgeLabel = "ACTION";
        if (action === "BORROW") {
            const count = typeof log.delta === "number" ? Math.abs(log.delta) : "";
            badgeLabel = count ? `${t("borrowLogs").toUpperCase()} -${count}` : t("borrowLogs").toUpperCase();
        } else if (action === "RETURN") {
            const count = typeof log.delta === "number" ? Math.abs(log.delta) : "";
            badgeLabel = count ? `${t("returnLogs").toUpperCase()} +${count}` : t("returnLogs").toUpperCase();
        }

        li.innerHTML = `
            <div class="log-item-main">
                <span class="log-badge log-badge-${action.toLowerCase()}">${escapeHtml(badgeLabel)}</span>
                <strong class="log-locker">${lockerName}</strong>
                <span class="log-user">${escapeHtml(t("byUser"))} ${username}</span>
            </div>
            <div class="log-item-meta">
                <span class="log-qty">${escapeHtml(t("remaining"))}: <strong>${qtyVal}${limitSuffix}</strong></span>
                <span class="log-time">${escapeHtml(timeString)}</span>
            </div>
        `;
        logList.appendChild(li);
    });
}

function initializeLogs() {
    if (!logList) return;
    ensureLogFilterToolbar();

    if (logsInitialized) return;
    logsInitialized = true;

    const recentLogsQuery = query(logsRef, limitToLast(50));
    onValue(recentLogsQuery, (snapshot) => {
        const entries = [];
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                entries.push(childSnapshot.val());
            });
        }
        // Show newest logs first
        allRecentLogs = entries.reverse();
        updateLogFilterCounts();
        renderFilteredLogs();
    });

    if (exportBtn) {
        exportBtn.addEventListener("click", () => {
            get(logsRef).then((snapshot) => {
                if (!snapshot.exists()) return;

                let csvContent = "data:text/csv;charset=utf-8,Locker,Action,Change,Remaining Qty,Limit,Username,State,Status,Timestamp\n";

                snapshot.forEach((childSnapshot) => {
                    const log = childSnapshot.val();
                    const action = resolveLogAction(log);
                    if (activeLogFilter !== "ALL" && action !== activeLogFilter) return;
                    if (logSearchTerm) {
                        const textMatch = `${log.relay || ""} ${log.username || ""} ${action}`
                            .toLowerCase()
                            .includes(logSearchTerm);
                        const timeMatch = matchesTimeQuery(log.timestamp, logSearchTerm);
                        if (!textMatch && !timeMatch) return;
                    }

                    const time = log.timestamp ? new Date(log.timestamp).toLocaleString() : "";
                    const state = log.state === 1 ? "ON (1)" : "OFF (0)";
                    const statusVal = log.status || "EMPTY";
                    const qtyVal = log.quantity !== undefined ? log.quantity : 0;
                    const limitVal = log.limit !== undefined ? log.limit : "";
                    const deltaVal = typeof log.delta === "number"
                        ? (log.delta > 0 ? `+${log.delta}` : `${log.delta}`)
                        : "";

                    const row = `"${log.relay || ""}","${action}","${deltaVal}","${qtyVal}","${limitVal}","${log.username || ""}","${state}","${statusVal}","${time}"`;
                    csvContent += row + "\n";
                });

                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                const filterSuffix = activeLogFilter.toLowerCase();
                link.setAttribute("download", `locker_activity_${filterSuffix}_${Date.now()}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            });
        });
    }
}

// ==========================================
// 4. Search Filtering (Lockers)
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
// 5. Language Change & Lifecycle Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    cardRefreshers.forEach((refreshFn) => refreshFn());
    updateLogToolbarLabels();
    renderFilteredLogs();
});

if (auth.currentUser) {
    initializeDashboard();
    initializeLogs();
}

window.addEventListener("userAuthenticated", () => {
    initializeDashboard();
    initializeLogs();
});