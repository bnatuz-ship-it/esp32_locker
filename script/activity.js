import { ref, get, remove, onValue, query, limitToLast } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { auth, db, rtdb, FIRESTORE_COLLECTIONS, RTDB_PATHS } from "./firebase-init.js";
import { t, getCurrentLanguage } from "./i18n.js";

const RELAY_LOGS_PATH = RTDB_PATHS?.relayLogs || "relayLogs";
const ROLES_PATH = RTDB_PATHS?.roles || "roles";
const USERS_COLLECTION = FIRESTORE_COLLECTIONS?.users || "users";

// ==========================================
// DOM References & State
// ==========================================
const logList = document.getElementById("logList");
const exportBtn = document.getElementById("exportBtn");
const globalSearchInput = document.getElementById("searchInput");

const PAGE_SIZE = 50;
const FETCH_STEP = 100;

let allFetchedLogs = [];
let activeLogFilter = "ALL";
let logSearchTerm = globalSearchInput ? globalSearchInput.value.toLowerCase().trim() : "";
let currentPage = 1;
let fetchLimit = 150;
let unsubscribeLogs = null;
let unsubscribeRoleExport = null;
let currentUserLabels = new Set();
let canExportLogs = false;
let exportBound = false;
let searchBound = false;
let initializingLogs = false;

function getLogsRef() {
    return ref(rtdb, RELAY_LOGS_PATH);
}

// ==========================================
// Helpers, Role Export Guard & Filtering
// ==========================================
function resolveLogAction(log) {
    if (log && typeof log.action === "string") {
        const normalized = log.action.trim().toUpperCase();
        if (normalized === "BORROW" || normalized === "RETURN") return normalized;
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

function escapeCsv(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function applyExportPermissionUI() {
    if (!exportBtn) return;
    exportBtn.disabled = !canExportLogs;
    exportBtn.classList.toggle("is-disabled", !canExportLogs);
    exportBtn.setAttribute("aria-disabled", String(!canExportLogs));
    exportBtn.title = canExportLogs
        ? t("exportCsv", "Export CSV")
        : t("exportPermissionRequired", "Your role does not have permission to export activity logs.");
}

function showExportPermissionWarning() {
    const message = t(
        "exportPermissionRequired",
        "Your role does not have permission to export activity logs."
    );
    const modal = document.getElementById("warningModal");
    const msgEl = document.getElementById("warningMessage") || modal?.querySelector("p");
    const okBtn = document.getElementById("warningOkBtn");

    if (!modal || !okBtn) {
        alert(message);
        return;
    }

    if (msgEl) msgEl.textContent = message;
    modal.style.display = "flex";

    const cleanup = () => {
        modal.style.display = "none";
        okBtn.removeEventListener("click", handleOk);
        modal.removeEventListener("click", handleBackdrop);
    };

    const handleOk = () => cleanup();
    const handleBackdrop = (e) => {
        if (e.target === modal) cleanup();
    };

    okBtn.addEventListener("click", handleOk, { once: true });
    modal.addEventListener("click", handleBackdrop, { once: true });
}

function stopWatchingRoleExport() {
    if (typeof unsubscribeRoleExport === "function") {
        unsubscribeRoleExport();
        unsubscribeRoleExport = null;
    }
}

async function refreshCurrentUserLabelsAndExportPermission(user) {
    currentUserLabels = new Set();
    stopWatchingRoleExport();
    canExportLogs = false;
    applyExportPermissionUI();

    if (!user) return;
    if (user.email) currentUserLabels.add(user.email.trim().toLowerCase());
    if (user.displayName) currentUserLabels.add(user.displayName.trim().toLowerCase());

    let roleKey = "staff";
    try {
        const snap = await getDoc(doc(db, USERS_COLLECTION, user.uid));
        if (snap.exists()) {
            const data = snap.data();
            if (data.displayName) currentUserLabels.add(String(data.displayName).trim().toLowerCase());
            if (data.email) currentUserLabels.add(String(data.email).trim().toLowerCase());
            if (data.position) {
                roleKey = String(data.position).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "staff";
            }
        }
    } catch (err) {
        console.warn("Could not load Firestore user profile for MINE filter / role export:", err);
    }

    const roleExportRef = ref(rtdb, `${ROLES_PATH}/${roleKey}/export`);
    unsubscribeRoleExport = onValue(
        roleExportRef,
        (snapshot) => {
            canExportLogs = snapshot.exists() && Number(snapshot.val()) === 1;
            applyExportPermissionUI();
        },
        (err) => {
            console.error("Failed to watch role export permission:", err);
            canExportLogs = false;
            applyExportPermissionUI();
        }
    );
}

function isLogByCurrentUser(log) {
    if (!log?.username || currentUserLabels.size === 0) return false;
    return currentUserLabels.has(String(log.username).trim().toLowerCase());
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

    return [
        date.toLocaleString().toLowerCase(),
        date.toLocaleDateString().toLowerCase(),
        `${month}/${day}`,
        `${day}/${month}`,
        `${month}/${day}/${year}`,
        `${day}/${month}/${year}`,
        `${year}-${month}-${day}`,
        `${hours24}:${minutes}`
    ].some((str) => str.includes(queryStr));
}

function matchesActiveFilters(log) {
    const action = resolveLogAction(log);
    if (activeLogFilter === "BORROW" && action !== "BORROW") return false;
    if (activeLogFilter === "RETURN" && action !== "RETURN") return false;
    if (activeLogFilter === "MINE" && !isLogByCurrentUser(log)) return false;

    if (logSearchTerm) {
        const textMatch = `${log.relay || ""} ${log.username || ""} ${action}`.toLowerCase().includes(logSearchTerm);
        if (!textMatch && !matchesTimeQuery(log.timestamp, logSearchTerm)) return false;
    }
    return true;
}

// ==========================================
// Toolbar & Pagination
// ==========================================
function updateLogFilterCounts() {
    const counts = {
        logCountAll: allFetchedLogs.length,
        logCountBorrow: allFetchedLogs.filter((i) => resolveLogAction(i) === "BORROW").length,
        logCountReturn: allFetchedLogs.filter((i) => resolveLogAction(i) === "RETURN").length,
        logCountMine: allFetchedLogs.filter((i) => isLogByCurrentUser(i)).length
    };
    Object.entries(counts).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    });
}

function updateLogToolbarLabels() {
    [
        ["ALL", "allLogs", "All", "logCountAll"],
        ["BORROW", "borrowLogs", "Borrow", "logCountBorrow"],
        ["RETURN", "returnLogs", "Return", "logCountReturn"],
        ["MINE", "myLogs", "My Logs", "logCountMine"]
    ].forEach(([filterKey, i18nKey, fallback, countId]) => {
        const btn = document.querySelector(`#logControlsBar .log-filter-btn[data-filter="${filterKey}"]`);
        if (btn) btn.innerHTML = `${escapeHtml(t(i18nKey, fallback))} (<span id="${countId}">0</span>)`;
    });
    updateLogFilterCounts();
    applyExportPermissionUI();
}

function bindGlobalSearchInput() {
    if (!globalSearchInput || searchBound) return;
    searchBound = true;
    globalSearchInput.addEventListener("input", (e) => {
        logSearchTerm = e.target.value.toLowerCase().trim();
        currentPage = 1;
        renderFilteredLogs();
    });
}

function ensurePaginationBar() {
    if (!logList || document.getElementById("logPaginationBar")) return;

    const bar = document.createElement("div");
    bar.id = "logPaginationBar";
    bar.className = "log-pagination-bar";
    bar.innerHTML = `
        <div class="log-pagination-nav">
            <button type="button" id="logPrevPageBtn" class="log-page-btn">&laquo; ${escapeHtml(t("prevPage", "Prev"))}</button>
            <span id="logPageInfo" class="log-page-info">Page 1 of 1</span>
            <button type="button" id="logNextPageBtn" class="log-page-btn">${escapeHtml(t("nextPage", "Next"))} &raquo;</button>
        </div>
        <div class="log-pagination-meta">
            <span id="logLoadedCountInfo" class="log-loaded-info"></span>
            <button type="button" id="logLoadMoreBtn" class="log-load-more-btn">${escapeHtml(t("loadMoreLogs", "Load Older (+100)"))}</button>
        </div>
    `;
    logList.parentNode.insertBefore(bar, logList.nextSibling);

    document.getElementById("logPrevPageBtn")?.addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage -= 1;
            renderFilteredLogs();
        }
    });
    document.getElementById("logNextPageBtn")?.addEventListener("click", () => {
        currentPage += 1;
        renderFilteredLogs();
    });
    document.getElementById("logLoadMoreBtn")?.addEventListener("click", () => {
        fetchLimit += FETCH_STEP;
        subscribeLogsQuery();
    });
}

function ensureLogFilterToolbar() {
    if (!logList) return;
    document.getElementById("logSearchInput")?.remove();

    let toolbar = document.getElementById("logControlsBar");
    if (!toolbar) {
        toolbar = document.createElement("div");
        toolbar.id = "logControlsBar";
        toolbar.className = "log-controls-bar";
        toolbar.innerHTML = `
            <div class="log-filter-tabs" role="group" aria-label="Filter activity logs">
                <button type="button" class="log-filter-btn active" data-filter="ALL">${escapeHtml(t("allLogs", "All"))} (<span id="logCountAll">0</span>)</button>
                <button type="button" class="log-filter-btn" data-filter="BORROW">${escapeHtml(t("borrowLogs", "Borrow"))} (<span id="logCountBorrow">0</span>)</button>
                <button type="button" class="log-filter-btn" data-filter="RETURN">${escapeHtml(t("returnLogs", "Return"))} (<span id="logCountReturn">0</span>)</button>
                <button type="button" class="log-filter-btn" data-filter="MINE">${escapeHtml(t("myLogs", "My Logs"))} (<span id="logCountMine">0</span>)</button>
            </div>
        `;
        logList.parentNode.insertBefore(toolbar, logList);

        const filterButtons = toolbar.querySelectorAll(".log-filter-btn");
        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                filterButtons.forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");
                activeLogFilter = btn.dataset.filter || "ALL";
                currentPage = 1;
                renderFilteredLogs();
            });
        });
    }

    if (exportBtn && exportBtn.parentElement !== toolbar) toolbar.appendChild(exportBtn);
    applyExportPermissionUI();
    ensurePaginationBar();
}

// ==========================================
// Rendering, Realtime & Export
// ==========================================
function renderFilteredLogs() {
    if (!logList) return;
    logList.innerHTML = "";

    const locale = getCurrentLanguage() === "vi" ? "vi-VN" : undefined;
    const filtered = allFetchedLogs.filter(matchesActiveFilters);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    if (pageItems.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "log-empty-item";
        emptyItem.textContent = allFetchedLogs.length === 0
            ? t("noLogsFound", "No history logs found.")
            : t("noMatchingLogs", "No matching logs for the current filter.");
        logList.appendChild(emptyItem);
    } else {
        pageItems.forEach((log) => {
            const action = resolveLogAction(log);
            const li = document.createElement("li");
            li.className = `log-item log-item-${action.toLowerCase()}`;

            const timeString = log.timestamp ? new Date(log.timestamp).toLocaleString(locale) : t("justNow", "Just now");
            const qtyVal = log.quantity ?? 0;
            const limitSuffix = log.limit !== undefined ? ` / ${log.limit}` : "";

            let badgeLabel = "ACTION";
            if (action === "BORROW") {
                const count = typeof log.delta === "number" ? Math.abs(log.delta) : "";
                badgeLabel = count ? `${t("borrowLogs", "Borrow").toUpperCase()} -${count}` : t("borrowLogs", "Borrow").toUpperCase();
            } else if (action === "RETURN") {
                const count = typeof log.delta === "number" ? Math.abs(log.delta) : "";
                badgeLabel = count ? `${t("returnLogs", "Return").toUpperCase()} +${count}` : t("returnLogs", "Return").toUpperCase();
            }

            li.innerHTML = `
                <div class="log-item-main">
                    <span class="log-badge log-badge-${action.toLowerCase()}">${escapeHtml(badgeLabel)}</span>
                    <strong class="log-locker">${escapeHtml(log.relay || "Locker")}</strong>
                    <span class="log-user">${escapeHtml(t("byUser", "by"))} ${escapeHtml(log.username || "Anonymous")}</span>
                </div>
                <div class="log-item-meta">
                    <span class="log-qty">${escapeHtml(t("remaining", "Remaining"))}: <strong>${qtyVal}${limitSuffix}</strong></span>
                    <span class="log-time">${escapeHtml(timeString)}</span>
                </div>
            `;
            logList.appendChild(li);
        });
    }

    const pageInfo = document.getElementById("logPageInfo");
    const prevBtn = document.getElementById("logPrevPageBtn");
    const nextBtn = document.getElementById("logNextPageBtn");
    const loadedInfo = document.getElementById("logLoadedCountInfo");
    const loadMoreBtn = document.getElementById("logLoadMoreBtn");

    if (pageInfo) pageInfo.textContent = t("pageOf", "Page {page} of {total}").replace("{page}", String(currentPage)).replace("{total}", String(totalPages));
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
    if (loadedInfo) loadedInfo.textContent = `${filtered.length} matching (loaded ${allFetchedLogs.length})`;
    if (loadMoreBtn) loadMoreBtn.style.display = allFetchedLogs.length < fetchLimit ? "none" : "inline-block";
}

function subscribeLogsQuery() {
    if (typeof unsubscribeLogs === "function") {
        unsubscribeLogs();
        unsubscribeLogs = null;
    }

    unsubscribeLogs = onValue(
        query(getLogsRef(), limitToLast(fetchLimit)),
        (snapshot) => {
            const entries = [];
            if (snapshot.exists()) {
                snapshot.forEach((child) => {
                    const val = child.val();
                    if (val && typeof val === "object") {
                        entries.push({ _key: child.key, ...val });
                    }
                });
            }
            allFetchedLogs = entries.reverse();
            updateLogFilterCounts();
            renderFilteredLogs();
        },
        (error) => {
            console.error("Failed to subscribe to relayLogs:", error);
            if (logList) {
                logList.innerHTML = `<li class="log-empty-item">${escapeHtml(t("failedLoadLogs", "Unable to load activity logs."))}</li>`;
            }
        }
    );
}

function bindExportHandler() {
    if (!exportBtn || exportBound) return;
    exportBound = true;

    exportBtn.addEventListener("click", async (event) => {
        if (!canExportLogs) {
            event.preventDefault();
            showExportPermissionWarning();
            return;
        }

        try {
            const logsRef = getLogsRef();
            const snapshot = await get(logsRef);
            if (!snapshot.exists()) return;

            const isFilteredView = activeLogFilter !== "ALL" || Boolean(logSearchTerm);
            let csvContent = "Locker,Action,Change,Remaining Qty,Limit,Username,State,Status,Timestamp\n";
            let exportedRows = 0;

            snapshot.forEach((child) => {
                const log = child.val();
                if (!log || typeof log !== "object" || !matchesActiveFilters(log)) return;

                const action = resolveLogAction(log);
                const deltaVal = typeof log.delta === "number" ? (log.delta > 0 ? `+${log.delta}` : `${log.delta}`) : "";
                csvContent += [
                    escapeCsv(log.relay || ""),
                    escapeCsv(action),
                    escapeCsv(deltaVal),
                    escapeCsv(log.quantity ?? 0),
                    escapeCsv(log.limit ?? ""),
                    escapeCsv(log.username || ""),
                    escapeCsv(log.state === 1 ? "ON (1)" : "OFF (0)"),
                    escapeCsv(log.status || "EMPTY"),
                    escapeCsv(log.timestamp ? new Date(log.timestamp).toLocaleString() : "")
                ].join(",") + "\n";
                exportedRows += 1;
            });

            if (exportedRows === 0) {
                alert(t("noMatchingLogs", "No matching logs for the current filter."));
                return;
            }

            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `locker_activity_${activeLogFilter.toLowerCase()}_${Date.now()}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            const confirmMsg = isFilteredView
                ? t("confirmClearFilteredLogs", "CSV exported ({count} matching rows). Delete ALL activity logs in Firebase anyway? Unexported logs will be lost.").replace("{count}", String(exportedRows))
                : t("confirmClearAllLogs", "CSV exported ({count} rows). Clear all activity logs in Firebase?").replace("{count}", String(exportedRows));

            if (!window.confirm(confirmMsg)) return;
            await remove(logsRef);
            allFetchedLogs = [];
            currentPage = 1;
            updateLogFilterCounts();
            renderFilteredLogs();
        } catch (error) {
            console.error("Failed to export or clear activity logs:", error);
            alert(t("exportClearLogsFailed", "Exported or failed while clearing activity logs."));
        }
    });
}

async function initializeLogs() {
    if (!logList || initializingLogs) return;
    initializingLogs = true;

    try {
        ensureLogFilterToolbar();
        bindGlobalSearchInput();
        bindExportHandler();

        if (auth.currentUser) await refreshCurrentUserLabelsAndExportPermission(auth.currentUser);
        if (!unsubscribeLogs) {
            subscribeLogsQuery();
        } else {
            updateLogFilterCounts();
            renderFilteredLogs();
        }
    } finally {
        initializingLogs = false;
    }
}

// ==========================================
// Lifecycle Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    updateLogToolbarLabels();
    const prevBtn = document.getElementById("logPrevPageBtn");
    const nextBtn = document.getElementById("logNextPageBtn");
    const loadMoreBtn = document.getElementById("logLoadMoreBtn");
    if (prevBtn) prevBtn.innerHTML = `&laquo; ${escapeHtml(t("prevPage", "Prev"))}`;
    if (nextBtn) nextBtn.innerHTML = `${escapeHtml(t("nextPage", "Next"))} &raquo;`;
    if (loadMoreBtn) loadMoreBtn.textContent = t("loadMoreLogs", "Load Older (+100)");
    renderFilteredLogs();
});

onAuthStateChanged(auth, async (user) => {
    await refreshCurrentUserLabelsAndExportPermission(user);
    if (user && logList) {
        await initializeLogs();
    } else if (!user && typeof unsubscribeLogs === "function") {
        unsubscribeLogs();
        unsubscribeLogs = null;
        allFetchedLogs = [];
        updateLogFilterCounts();
        renderFilteredLogs();
    }
});

if (auth.currentUser) initializeLogs();
window.addEventListener("userAuthenticated", initializeLogs);