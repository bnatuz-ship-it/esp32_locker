import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {
    ref,
    get,
    set,
    update,
    remove,
    push,
    onValue
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import {
    auth,
    db,
    rtdb,
    DEFAULT_AVATAR_SRC,
    FIRESTORE_COLLECTIONS,
    RTDB_PATHS
} from "./firebase-init.js";
import { t } from "./i18n.js";

export { DEFAULT_AVATAR_SRC };

const ACTIVE_LOANS_PATH = RTDB_PATHS.activeLoans || "activeLoans";
const RELAYS_PATH = RTDB_PATHS.relays || "relays";
const RELAY_LOGS_PATH = RTDB_PATHS.relayLogs || "relayLogs";
const EMPTY_LOCKER_IMAGE = "empty.webp";

// ==========================================
// DOM References
// ==========================================
const usernameEl = document.getElementById("username");
const emailEl = document.getElementById("email");
const idnumberEl = document.getElementById("idnumber");
const positionEl = document.getElementById("position");
const navProfileAvatar = document.getElementById("navProfileAvatar");
const profileAvatar = document.getElementById("profileAvatar");
const borrowedToolsListEl = document.getElementById("borrowedToolsList");


let activeLoansUnsub = null;
let currentLoansMap = {};
let currentProfileData = null;
const returningRelayKeys = new Set();

// ==========================================
// Helpers
// ==========================================
function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function getActorLabel(user) {
    return (
        currentProfileData?.displayName ||
        user?.displayName ||
        currentProfileData?.email ||
        user?.email ||
        "Anonymous"
    );
}

function bindAvatarFallback(imgEl) {
    if (!imgEl || imgEl.dataset.avatarFallbackBound === "true") return;
    imgEl.dataset.avatarFallbackBound = "true";
    imgEl.addEventListener("error", () => {
        if (imgEl.getAttribute("src") !== DEFAULT_AVATAR_SRC) {
            imgEl.src = DEFAULT_AVATAR_SRC;
        }
    });
}

function formatRelayNumberLabel(relayKey) {
    const match = String(relayKey || "").match(/(\d+)/);
    const numStr = match ? match[1].padStart(2, "0") : String(relayKey || "");
    return `${t("number", "Number")}: ${numStr}`;
}

// ==========================================
// Avatar & Profile Tab Rendering
// ==========================================
export function syncAvatars(photoURL) {
    const cleanUrl = typeof photoURL === "string" ? photoURL.trim() : "";
    const finalSrc = cleanUrl !== "" ? cleanUrl : DEFAULT_AVATAR_SRC;

    [navProfileAvatar, profileAvatar].forEach((imgEl) => {
        if (!imgEl) return;
        bindAvatarFallback(imgEl);
        if (imgEl.getAttribute("src") !== finalSrc) {
            imgEl.src = finalSrc;
        }
    });
}

export function renderProfileTab(user, userData = {}) {
    currentProfileData = userData;
    if (usernameEl) usernameEl.textContent = userData.displayName || "N/A";
    if (emailEl) emailEl.textContent = userData.email || user?.email || "N/A";
    if (idnumberEl) idnumberEl.textContent = userData.idnumber || "N/A";
    if (positionEl) positionEl.textContent = userData.position || "N/A";
    syncAvatars(userData.photoURL);
}

export function resetProfileTab() {
    currentProfileData = null;
    currentLoansMap = {};
    if (usernameEl) usernameEl.textContent = "N/A";
    if (emailEl) emailEl.textContent = "N/A";
    if (idnumberEl) idnumberEl.textContent = "N/A";
    if (positionEl) positionEl.textContent = "N/A";
    syncAvatars("");
    renderBorrowedToolsList({});
}

// ==========================================
// Active Loans (Shared Export + Profile UI)
// ==========================================
export async function recordBorrowedLoan(uid, { relayKey, lockerName, imageUrl, quantity, limit, borrowerName }) {
    const qtyToAdd = Math.max(0, Number(quantity) || 0);
    if (!uid || !relayKey || qtyToAdd <= 0) return;

    const loanRef = ref(rtdb, `${ACTIVE_LOANS_PATH}/${uid}/${relayKey}`);
    const snap = await get(loanRef);
    const existing = snap.exists() ? snap.val() : {};
    const nextQty = (Number(existing.quantity) || 0) + qtyToAdd;

    await set(loanRef, {
        relayKey,
        lockerName: lockerName || existing.lockerName || relayKey,
        imageUrl: imageUrl ?? existing.imageUrl ?? "",
        quantity: nextQty,
        limit: limit ?? existing.limit ?? 10,
        borrowerName: borrowerName || existing.borrowerName || auth.currentUser?.displayName || auth.currentUser?.email || uid,
        updatedAt: Date.now()
    });
}

function renderBorrowedToolsList(loansObj = {}) {
    if (!borrowedToolsListEl) return;

    const entries = Object.entries(loansObj || {})
        .map(([key, item]) => ({
            relayKey: item?.relayKey || key,
            lockerName: item?.lockerName || key,
            imageUrl: item?.imageUrl || "",
            quantity: Number(item?.quantity) || 0,
            limit: item?.limit,
            updatedAt: Number(item?.updatedAt) || 0
        }))
        .filter((item) => item.quantity > 0)
        .sort((a, b) => b.updatedAt - a.updatedAt);

    if (entries.length === 0) {
        borrowedToolsListEl.innerHTML = `
            <p class="borrowed-tools-empty">${escapeHtml(t("noBorrowedTools", "You have no borrowed tools right now."))}</p>
        `;
        return;
    }

    borrowedToolsListEl.innerHTML = entries.map((item) => {
        const isBusy = returningRelayKeys.has(item.relayKey);
        const imgSrc = item.imageUrl && item.imageUrl.trim() !== "" ? item.imageUrl.trim() : EMPTY_LOCKER_IMAGE;
        const limitText = item.limit !== undefined ? ` / ${escapeHtml(item.limit)}` : "";

        return `
            <div class="borrowed-tool-item" data-relay-key="${escapeHtml(item.relayKey)}">
                <div class="borrowed-tool-info">
                    <img
                        src="${escapeHtml(imgSrc)}"
                        alt="${escapeHtml(item.lockerName)}"
                        class="borrowed-tool-img"
                        onerror="this.onerror=null;this.src='${EMPTY_LOCKER_IMAGE}';"
                    >
                    <div class="borrowed-tool-meta">
                        <div class="borrowed-tool-name">${escapeHtml(item.lockerName)}</div>
                        <div class="borrowed-tool-sub">
                            <span>${escapeHtml(formatRelayNumberLabel(item.relayKey))}</span>
                            <span class="borrowed-tool-qty">${escapeHtml(t("quantity", "Quantity"))}: ${item.quantity}${limitText}</span>
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    class="borrowed-return-btn"
                    data-return-relay="${escapeHtml(item.relayKey)}"
                    ${isBusy ? "disabled" : ""}
                >
                    ${escapeHtml(t("return", "Return"))}
                </button>
            </div>
        `;
    }).join("");
}

function stopWatchingActiveLoans() {
    if (typeof activeLoansUnsub === "function") {
        activeLoansUnsub();
        activeLoansUnsub = null;
    }
}

function watchActiveLoans(uid) {
    stopWatchingActiveLoans();
    if (!uid || !borrowedToolsListEl) return;

    const loansRef = ref(rtdb, `${ACTIVE_LOANS_PATH}/${uid}`);
    activeLoansUnsub = onValue(
        loansRef,
        (snapshot) => {
            currentLoansMap = snapshot.exists() ? snapshot.val() || {} : {};
            renderBorrowedToolsList(currentLoansMap);
        },
        (error) => {
            console.error("Failed to watch active loans:", error);
        }
    );
}

async function handleReturnFromProfile(relayKey) {
    const user = auth.currentUser;
    if (!user || !relayKey || returningRelayKeys.has(relayKey)) return;

    const loan = currentLoansMap[relayKey];
    const heldQty = Number(loan?.quantity) || 0;
    if (heldQty <= 0) return;

    const lockerName = loan?.lockerName || relayKey;
    const promptMsg = t(
        "promptReturnQty",
        "Enter quantity to return to {locker} (Borrowed: {qty}):"
    )
        .replace("{locker}", lockerName)
        .replace("{qty}", String(heldQty))
        .replace("{space}", String(heldQty));

    const rawInput = window.prompt(promptMsg, "1");
    if (rawInput === null) return;

    const returnQty = Number.parseInt(rawInput, 10);
    if (!Number.isFinite(returnQty) || returnQty <= 0 || returnQty > heldQty) {
        window.alert(t("invalidReturnQty", "Please enter a valid quantity between 1 and {qty}.").replace("{qty}", String(heldQty)));
        return;
    }

    returningRelayKeys.add(relayKey);
    renderBorrowedToolsList(currentLoansMap);

    try {
        const relayRef = ref(rtdb, `${RELAYS_PATH}/${relayKey}`);
        const relaySnap = await get(relayRef);
        const relayData = relaySnap.exists() ? relaySnap.val() : {};

        const currentQty = Number(relayData.quantity) || 0;
        const limit = Number(relayData.limit) || Number(loan?.limit) || 10;
        const nextQty = Math.min(limit, currentQty + returnQty);
        const isInactive = String(relayData.status || "").trim().toUpperCase() === "INACTIVE";
        const nextStatus = isInactive ? "INACTIVE" : (nextQty > 0 ? "READY" : "EMPTY");
        const resolvedName = relayData.name || lockerName;

        await update(relayRef, {
            quantity: nextQty,
            status: nextStatus,
            state: 1
        });

        const remainingLoanQty = heldQty - returnQty;
        const loanRef = ref(rtdb, `${ACTIVE_LOANS_PATH}/${user.uid}/${relayKey}`);
        if (remainingLoanQty > 0) {
            await update(loanRef, {
                quantity: remainingLoanQty,
                updatedAt: Date.now()
            });
        } else {
            await remove(loanRef);
        }

        await push(ref(rtdb, RELAY_LOGS_PATH), {
            relay: resolvedName,
            relayKey,
            action: "RETURN",
            delta: returnQty,
            quantity: nextQty,
            limit,
            username: getActorLabel(user),
            state: 1,
            status: nextStatus,
            timestamp: Date.now()
        });
    } catch (error) {
        console.error(`Failed to return tool from ${relayKey}:`, error);
        window.alert(t("returnFailed", "Failed to return tool. Please try again."));
    } finally {
        returningRelayKeys.delete(relayKey);
        renderBorrowedToolsList(currentLoansMap);
    }
}

// ==========================================
// Event & Auth Lifecycle Hooks
// ==========================================
bindAvatarFallback(navProfileAvatar);
bindAvatarFallback(profileAvatar);

borrowedToolsListEl?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-return-relay]");
    if (!btn) return;
    const relayKey = btn.getAttribute("data-return-relay");
    handleReturnFromProfile(relayKey);
});

window.addEventListener("languageChanged", () => {
    renderBorrowedToolsList(currentLoansMap);
});

window.addEventListener("userAuthenticated", (event) => {
    const { user, userData } = event.detail || {};
    renderProfileTab(user, userData);
    if (user?.uid) watchActiveLoans(user.uid);
});

window.addEventListener("userLoggedOut", () => {
    stopWatchingActiveLoans();
    resetProfileTab();
});

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        stopWatchingActiveLoans();
        resetProfileTab();
        return;
    }

    watchActiveLoans(user.uid);

    try {
        const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.users, user.uid));
        renderProfileTab(user, snap.exists() ? snap.data() : { email: user.email });
    } catch (err) {
        console.error("Failed to load profile tab data:", err);
        renderProfileTab(user, { email: user.email });
    }
});