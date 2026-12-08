// Import Firebase modules using version 13.2.0 uniformly
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getDatabase, ref, get, onValue, query, limitToLast } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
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

// Initialize Firebase services (reuses default app if already created by dashboard.js)
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// UI Containers & References
const logList = document.getElementById("logList");
const logsRef = ref(db, "relayLogs");
const exportBtn = document.getElementById("exportBtn");

// Activity Log Filter State
let allRecentLogs = [];
let activeLogFilter = "ALL"; // "ALL" | "BORROW" | "RETURN"
let logSearchTerm = "";
let logsInitialized = false;

// ==========================================
// 1. Activity Logs, Filtering & CSV Export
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

function matchesTimeQuery(timestamp, queryStr) {
    if (!queryStr) return true;
    if (!timestamp) return t("justNow", "Just now").toLowerCase().includes(queryStr);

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

    return searchableFormats.some((str) => str.includes(queryStr));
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
// 2. Language Change & Lifecycle Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    updateLogToolbarLabels();
    renderFilteredLogs();
});

if (auth.currentUser) {
    initializeLogs();
}

window.addEventListener("userAuthenticated", () => {
    initializeLogs();
});