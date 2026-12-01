// Import Firebase modules uniformly (version 13.2.0)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signOut,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {
    getDatabase,
    ref,
    get,
    set,
    push,
    remove,
    serverTimestamp,
    onValue,
    query,
    limitToLast
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import {
    getFirestore,
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

// ==========================================
// 0. Firebase Initialization (Single Instance)
// ==========================================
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const rtdb = getDatabase(app);
const db = rtdb;
const firestore = getFirestore(app);

// ==========================================
// 1. Internationalization (i18n)
// ==========================================
export const TRANSLATIONS = {
    en: {
        // Sidebar & Header
        profile: "Profile",
        dashboard: "Dashboard",
        activity: "Activity",
        users: "Users",
        permissions: "Permissions",
        config: "Config",
        settings: "Settings",
        logout: "Logout",
        searchLockersPlaceholder: "Type to search lockers or users...",

        // Settings Modal
        settingsTitle: "Settings",
        languageLabel: "Language:",
        darkModeLabel: "Dark Mode:",
        darkModeOff: "Off",
        darkModeOn: "On",
        close: "Close",

        // View Headings & Descriptions
        RelayDashboard: "Dashboard",
        Activity: "Activity Log",
        UserList: "User List",
        Permission: "User Permission",
        Config: "Locker Configuration",
        usersDescription: "Manage and search your registered locker users here.",

        // Profile View
        yourProfile: "Your Profile",
        usernameLabel: "Username:",
        emailLabel: "Email:",
        idNumberLabel: "ID Number:",
        positionLabel: "Position:",

        // Locker Cards & Actions
        turn: "Turn",
        status: "Status",
        quantity: "Quantity",
        borrow: "Borrow",
        return: "Return",
        ready: "READY",
        empty: "EMPTY",
        inactive: "INACTIVE",
        offline: "Offline",
        onState: "ON (1)",
        offState: "OFF (0)",
        cannotBorrowEmpty: "Cannot borrow {locker}: Item quantity is 0 (EMPTY).",
        promptBorrowQty: "Enter quantity to borrow from {locker} (Available: {qty}):",
        cannotReturnFull: "Cannot return to {locker}: Locker is full ({qty}/{limit}).",
        promptReturnQty: "Enter quantity to return to {locker} (Max space: {space}):",

        // Activity Logs
        allLogs: "All",
        borrowLogs: "Borrow",
        returnLogs: "Return",
        filterLogsPlaceholder: "Filter by locker, user, or date",
        remaining: "Remaining",
        byUser: "by",
        justNow: "Just now",
        noLogsFound: "No history logs found.",
        noMatchingLogs: "No matching logs for the current filter.",
        exportCsv: "Export CSV",

        // User List Table
        displayNameCol: "Display Name",
        idNumberCol: "ID Number",
        positionCol: "Position",
        emailCol: "Email",
        loadingUsers: "Loading users...",

        // User Edit Modal
        editUserTitle: "Edit User Profile",
        editDisplayNameLabel: "Display Name:",
        editPhoneLabel: "Phone Number:",
        editPhonePlaceholder: "Enter phone number...",
        editIdNumberLabel: "ID Number:",
        editPositionLabel: "Position:",
        editPhotoUrlLabel: "Photo URL:",
        editPhotoUrlPlaceholder: "Paste image link here...",
        editEmailLabel: "Email (Read-only):",
        saveUserChanges: "Save Changes",
        cancelBtn: "Cancel",

        // Permissions View
        permissionsTitle: "User Permissions",
        permissionsDescription: "Configure feature access levels for roles.",
        featureCol: "Feature",
        accessSuffix: "Access",
        loadingPermissions: "Loading permission matrix...",
        savePermissions: "Save Permission Changes",
        deleteRoleBtn: "Delete",
        confirmDeleteRole: "Delete role \"{role}\"?",
        cannotDeleteDefaultRole: "Default roles (Staff and Manager) cannot be deleted.",
        roleDeletedSuccess: "Role \"{role}\" deleted.",
        roleDeleteFailed: "Failed to delete role: ",
        addNewRoleBtn: "Add New Role",
        newRolePlaceholder: "New position...",

        // Locker Config View
        configViewTitle: "Locker Configuration",
        configViewDescription: "Manage locker names, image URLs, quantities, and operational states.",
        lockerConfigCardTitle: "Locker {index} Config",
        configNameLabel: "Name:",
        configImageUrlLabel: "Image URL:",
        configImageUrlPlaceholder: "Paste image link...",
        configQuantityLabel: "Quantity:",
        configLimitLabel: "Limit (Max):",
        configStateLabel: "State (0 or 1):",
        configSensorLabel: "Sensor (0 or 1):",
        configSensorPlaceholder: "0 = Closed, 1 = Open",
        configStatusModeLabel: "Status Mode:",
        configStatusAutoOption: "Auto (READY / EMPTY)",
        configStatusInactiveOption: "INACTIVE",
        configCurrentStatusLabel: "Current Status (Read-only):",
        configSaveBtn: "Save Changes",
        configSavedSuccess: "{name} configuration saved successfully!",
        configSaveFailed: "Failed to save configuration.",

        // ESP32 Toast Notifications
        waitingLockerOpen: "Please wait for {locker} to open...",
        lockerOpenedSuccess: "{locker} successfully opened!",
        doorNotClosedTitle: "Door Open Warning",
        doorNotClosedWarning: "{locker} is not closed properly! Please push the door firmly until it locks."
    },

    vi: {
        // Sidebar & Header
        profile: "Hồ sơ",
        dashboard: "Bảng điều khiển",
        activity: "Nhật ký",
        users: "Người dùng",
        permissions: "Phân quyền",
        config: "Tuỳ chỉnh",
        settings: "Cài đặt",
        logout: "Đăng xuất",
        searchLockersPlaceholder: "Tìm kiếm tủ hoặc người dùng...",

        // Settings Modal
        settingsTitle: "Cài đặt",
        languageLabel: "Ngôn ngữ:",
        darkModeLabel: "Chế độ tối:",
        darkModeOff: "Tắt",
        darkModeOn: "Bật",
        close: "Đóng",

        // View Headings & Descriptions
        RelayDashboard: "Bảng điều khiển",
        Activity: "Nhật ký hoạt động",
        UserList: "Danh sách nhân viên",
        Permission: "Cấp quyền quản lý",
        Config: "Tuỳ chỉnh trạng thái tủ khoá",
        usersDescription: "Quản lý và tìm kiếm người dùng đã đăng ký tại đây.",

        // Profile View
        yourProfile: "Thông tin cá nhân",
        usernameLabel: "Tên:",
        emailLabel: "Email:",
        idNumberLabel: "Mã ID:",
        positionLabel: "Vị trí:",

        // Locker Cards & Actions
        turn: "Trạng thái bật",
        status: "Tình trạng",
        quantity: "Số lượng",
        borrow: "Mượn",
        return: "Trả",
        ready: "SẴN SÀNG",
        empty: "TRỐNG",
        inactive: "NGƯNG HOẠT ĐỘNG",
        offline: "Ngoại tuyến",
        onState: "BẬT (1)",
        offState: "TẮT (0)",
        cannotBorrowEmpty: "Không thể mượn {locker}: Số lượng đang bằng 0 (TRỐNG).",
        promptBorrowQty: "Nhập số lượng muốn mượn từ {locker} (Có sẵn: {qty}):",
        cannotReturnFull: "Không thể trả {locker}: Tủ đã đầy ({qty}/{limit}).",
        promptReturnQty: "Nhập số lượng muốn trả {locker} (Còn trống: {space}):",

        // Activity Logs
        allLogs: "Tất cả",
        borrowLogs: "Mượn",
        returnLogs: "Trả",
        filterLogsPlaceholder: "Lọc từ khoá theo tủ, người dùng hoặc ngày",
        remaining: "Còn lại",
        byUser: "bởi",
        justNow: "Vừa xong",
        noLogsFound: "Không tìm thấy nhật ký nào.",
        noMatchingLogs: "Không có nhật ký khớp với bộ lọc hiện tại.",
        exportCsv: "Xuất file CSV",

        // User List Table
        displayNameCol: "Tên hiển thị",
        idNumberCol: "Mã ID",
        positionCol: "Vị trí",
        emailCol: "Email",
        loadingUsers: "Đang tải danh sách người dùng...",

        // User Edit Modal
        editUserTitle: "Chỉnh sửa hồ sơ người dùng",
        editDisplayNameLabel: "Tên hiển thị:",
        editPhoneLabel: "Số điện thoại:",
        editPhonePlaceholder: "Nhập số điện thoại...",
        editIdNumberLabel: "Mã ID:",
        editPositionLabel: "Vị trí:",
        editPhotoUrlLabel: "Liên kết ảnh (Photo URL):",
        editPhotoUrlPlaceholder: "Dán liên kết ảnh tại đây...",
        editEmailLabel: "Email (Chỉ đọc):",
        saveUserChanges: "Lưu thay đổi",
        cancelBtn: "Hủy",

        // Permissions View
        permissionsTitle: "Phân quyền người dùng",
        permissionsDescription: "Cấp quyền truy cập cho từng vị trí.",
        featureCol: "Tính năng",
        accessSuffix: "(Được phép truy cập)",
        loadingPermissions: "Đang tải bảng phân quyền...",
        savePermissions: "Lưu thay đổi phân quyền",
        deleteRoleBtn: "Xóa",
        confirmDeleteRole: "Xóa vị trí \"{role}\"?",
        cannotDeleteDefaultRole: "Không thể xóa vị trí mặc định (Staff và Manager).",
        roleDeletedSuccess: "Đã xóa vị trí \"{role}\".",
        roleDeleteFailed: "Xóa vị trí thất bại: ",
        addNewRoleBtn: "Thêm vị trí",
        newRolePlaceholder: "Vị trí mới...",

        // Locker Config View
        configViewTitle: "Tuỳ chỉnh trạng thái tủ",
        configViewDescription: "Quản lý tên ngăn tủ, liên kết ảnh, số lượng và trạng thái hoạt động.",
        lockerConfigCardTitle: "Tuỳ chỉnh tủ {index}",
        configNameLabel: "Tên:",
        configImageUrlLabel: "Liên kết ảnh:",
        configImageUrlPlaceholder: "Dán liên kết ảnh...",
        configQuantityLabel: "Số lượng:",
        configLimitLabel: "Giới hạn:",
        configStateLabel: "Trạng thái (0 hoặc 1):",
        configSensorLabel: "Cảm biến (0 hoặc 1):",
        configSensorPlaceholder: "0 = Đóng, 1 = Mở",
        configStatusModeLabel: "Chế độ trạng thái:",
        configStatusAutoOption: "Tự động (READY / EMPTY)",
        configStatusInactiveOption: "INACTIVE",
        configCurrentStatusLabel: "Trạng thái hiện tại (Chỉ đọc):",
        configSaveBtn: "Lưu thay đổi",
        configSavedSuccess: "Đã lưu cấu hình {name} thành công!",
        configSaveFailed: "Lưu cấu hình thất bại.",

        // ESP32 Toast Notifications
        waitingLockerOpen: "Vui lòng chờ hệ thống mở ô chứa {locker}...",
        lockerOpenedSuccess: "Đã mở {locker} thành công!",
        doorNotClosedTitle: "Cảnh báo cửa chưa đóng chặt",
        doorNotClosedWarning: "Tủ chứa {locker} chưa được đóng chặt! Vui lòng đẩy cửa vào cho đến khi khóa chốt."
    }
};

function syncLanguageDocumentState(lang) {
    const normalized = TRANSLATIONS[lang] ? lang : "en";
    document.documentElement.lang = normalized;
    document.body?.classList.toggle("lang-vi", normalized === "vi");
}

export function getCurrentLanguage() {
    const saved = localStorage.getItem("appLanguage");
    return saved && TRANSLATIONS[saved] ? saved : "en";
}

export function t(key, fallback = "") {
    const lang = getCurrentLanguage();
    return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;
}

export function applyTranslations(root = document) {
    const lang = getCurrentLanguage();
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    syncLanguageDocumentState(lang);

    root.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (dict[key] !== undefined) {
            el.textContent = dict[key];
        }
    });

    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        const key = el.getAttribute("data-i18n-placeholder");
        if (dict[key] !== undefined) {
            el.setAttribute("placeholder", dict[key]);
        }
    });
}

export function setLanguage(lang) {
    if (!TRANSLATIONS[lang]) return;
    localStorage.setItem("appLanguage", lang);
    syncLanguageDocumentState(lang);
    applyTranslations();
    window.dispatchEvent(new CustomEvent("languageChanged", { detail: { lang } }));
}

// ==========================================
// 2. Settings, Sidebar & Dark Mode
// ==========================================
function initSettingsAndSidebar() {
    const body = document.body;
    const sidebar = body.querySelector("nav");
    const sidebarToggle = body.querySelector(".sidebar-toggle");

    const openSettingsBtn = document.getElementById("openSettingsBtn");
    const settingsModal = document.getElementById("settingsModal");
    const closeSettingsBtn = document.getElementById("closeSettingsBtn");
    const languageSelect = document.getElementById("languageSelect");
    const darkModeSelect = document.getElementById("darkModeSelect");

    const DARK_MODE_STORAGE_KEY = "dashboardDarkMode";

    function applyDarkMode(enabled) {
        const isEnabled = Boolean(enabled);
        body.classList.toggle("dark", isEnabled);
        if (darkModeSelect) {
            darkModeSelect.value = isEnabled ? "on" : "off";
        }
        try {
            localStorage.setItem(DARK_MODE_STORAGE_KEY, isEnabled ? "on" : "off");
        } catch (_) {
            // Ignore storage errors in restricted contexts
        }
    }

    const savedDarkMode = (() => {
        try {
            return localStorage.getItem(DARK_MODE_STORAGE_KEY) === "on";
        } catch (_) {
            return body.classList.contains("dark");
        }
    })();
    applyDarkMode(savedDarkMode);

    if (sidebar && localStorage.getItem("sidebarState") === "closed") {
        sidebar.classList.add("close");
    }

    const initialLanguage = getCurrentLanguage();
    syncLanguageDocumentState(initialLanguage);
    if (languageSelect) {
        languageSelect.value = initialLanguage;
    }
    applyTranslations();

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener("click", () => {
            sidebar.classList.toggle("close");
            localStorage.setItem("sidebarState", sidebar.classList.contains("close") ? "closed" : "open");
        });
    }

    if (openSettingsBtn && settingsModal) {
        openSettingsBtn.addEventListener("click", (e) => {
            e.preventDefault();
            const currentLang = getCurrentLanguage();
            syncLanguageDocumentState(currentLang);
            if (languageSelect) {
                languageSelect.value = currentLang;
            }
            if (darkModeSelect) {
                darkModeSelect.value = body.classList.contains("dark") ? "on" : "off";
            }
            settingsModal.style.display = "flex";
        });
    }

    if (closeSettingsBtn && settingsModal) {
        closeSettingsBtn.addEventListener("click", () => {
            settingsModal.style.display = "none";
        });
    }

    if (settingsModal) {
        settingsModal.addEventListener("click", (e) => {
            if (e.target === settingsModal) {
                settingsModal.style.display = "none";
            }
        });
    }

    if (languageSelect) {
        languageSelect.addEventListener("change", (e) => {
            setLanguage(e.target.value);
        });
    }

    if (darkModeSelect) {
        darkModeSelect.addEventListener("change", (e) => {
            applyDarkMode(e.target.value === "on");
        });
    }
}

// ==========================================
// 3. Authentication & User Profile
// ==========================================
function initAuthAndProfile() {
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

    if (showRegisterModalBtn && showLoginModalBtn) {
        showRegisterModalBtn.addEventListener("click", (e) => {
            e.preventDefault();
            if (loginModal) loginModal.style.display = "none";
            if (registerModal) registerModal.style.display = "flex";
        });

        showLoginModalBtn.addEventListener("click", (e) => {
            e.preventDefault();
            if (registerModal) registerModal.style.display = "none";
            if (loginModal) loginModal.style.display = "flex";
        });
    }

    onAuthStateChanged(auth, (user) => {
        if (user) {
            if (loginModal) loginModal.style.display = "none";
            if (registerModal) registerModal.style.display = "none";

            const userDocRef = doc(firestore, "users", user.uid);
            getDoc(userDocRef)
                .then((docSnapshot) => {
                    const userData = docSnapshot.exists() ? docSnapshot.data() : {};

                    if (username) username.textContent = userData.displayName || "N/A";
                    if (email) email.textContent = userData.email || user.email || "N/A";
                    if (idnumber) idnumber.textContent = userData.idnumber || "N/A";
                    if (position) position.textContent = userData.position || "N/A";

                    const userPhoto = userData.photoURL;
                    const finalPhotoSrc = (userPhoto && userPhoto.trim() !== "") ? userPhoto : "default_user.jpg";

                    if (navProfileAvatar) navProfileAvatar.src = finalPhotoSrc;
                    if (profileAvatar) profileAvatar.src = finalPhotoSrc;

                    window.dispatchEvent(new CustomEvent("userAuthenticated", { detail: { user, userData } }));
                })
                .catch((error) => {
                    console.error("Error fetching user data:", error);
                    window.dispatchEvent(new CustomEvent("userAuthenticated", { detail: { user, userData: {} } }));
                });
        } else {
            if (registerModal) registerModal.style.display = "none";
            if (loginModal) loginModal.style.display = "flex";
        }
    });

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

                await setDoc(doc(firestore, "users", user.uid), {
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

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            signOut(auth)
                .then(() => {
                    window.location.reload();
                })
                .catch((error) => {
                    alert(error.message);
                });
        });
    }
}

// ==========================================
// 4. Locker Dashboard, Logs & Search
// ==========================================
const relayContainer = document.getElementById("relayContainer");
const logList = document.getElementById("logList");
const logsRef = ref(rtdb, "relayLogs");
const searchInput = document.getElementById("searchInput");
const exportBtn = document.getElementById("exportBtn");

let allRecentLogs = [];
let activeLogFilter = "ALL";
let logSearchTerm = "";
let logsInitialized = false;
let dashboardInitialized = false;
const cardRefreshers = [];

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
            const enteredQty = inputEl ? parseInt(inputEl.value, 10) : 1;
            cleanup();
            resolve({ confirmed: true, quantity: Number.isNaN(enteredQty) || enteredQty < 1 ? 1 : enteredQty });
        };

        const handleNo = () => {
            modal.style.display = "none";
            cleanup();
            resolve({ confirmed: false, quantity: 0 });
        };

        const cleanup = () => {
            yesBtn?.removeEventListener("click", handleYes);
            noBtn?.removeEventListener("click", handleNo);
        };

        yesBtn?.addEventListener("click", handleYes);
        noBtn?.addEventListener("click", handleNo);
    });
}

function initializeDashboard() {
    if (!relayContainer || dashboardInitialized) return;
    dashboardInitialized = true;
    relayContainer.innerHTML = "";
    cardRefreshers.length = 0;

    for (let i = 1; i <= 11; i++) {
        const relayKey = `relay${i}`;
        const relayRef = ref(rtdb, relayKey);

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

        let currentState = 0;
        let currentSensor = 0;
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
                currentSensor = snapshotVal.sensor !== undefined ? (Number(snapshotVal.sensor) === 1 ? 1 : 0) : 0;
                currentName = snapshotVal.name || `Locker ${i}`;
                currentImageUrl = snapshotVal.imageUrl || "";
                currentQuantity = snapshotVal.quantity !== undefined ? snapshotVal.quantity : 0;
                currentLimit = snapshotVal.limit !== undefined ? Math.max(1, parseInt(snapshotVal.limit, 10) || 10) : 10;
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

        get(relayRef).then((snapshot) => {
            if (snapshot.exists()) {
                applySnapshotValue(snapshot.val());
            }
        });

        onValue(relayRef, (snapshot) => {
            applySnapshotValue(snapshot.val());
        });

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
                action: actionType,
                delta: qtyDelta,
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
                sensor: currentSensor,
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

        borrowBtn?.addEventListener("click", async () => {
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

        returnBtn?.addEventListener("click", async () => {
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

function updateLogToolbarLabels() {
    const btnAll = document.querySelector('#logControlsBar .log-filter-btn[data-filter="ALL"]');
    const btnBorrow = document.querySelector('#logControlsBar .log-filter-btn[data-filter="BORROW"]');
    const btnReturn = document.querySelector('#logControlsBar .log-filter-btn[data-filter="RETURN"]');
    const logSearchInput = document.getElementById("logSearchInput");

    if (btnAll) btnAll.innerHTML = `${t("allLogs")} (<span id="logCountAll">0</span>)`;
    if (btnBorrow) btnBorrow.innerHTML = `${t("borrowLogs")} (<span id="logCountBorrow">0</span>)`;
    if (btnReturn) btnReturn.innerHTML = `${t("returnLogs")} (<span id="logCountReturn">0</span>)`;
    if (logSearchInput) logSearchInput.placeholder = t("filterLogsPlaceholder");

    updateLogFilterCounts();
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

if (searchInput) {
    searchInput.addEventListener("input", (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();

        const userRows = document.querySelectorAll("#userTableBody tr");
        userRows.forEach((row) => {
            const rowText = row.textContent.toLowerCase();
            row.style.display = (rowText.includes(searchTerm) || searchTerm === "") ? "" : "none";
        });

        const lockerCards = document.querySelectorAll(".relay-card");
        lockerCards.forEach((card) => {
            const cardText = card.textContent.toLowerCase();
            card.style.display = (cardText.includes(searchTerm) || searchTerm === "") ? "" : "none";
        });
    });
}

// ==========================================
// 5. User Management (Firestore)
// ==========================================
const userTableBody = document.getElementById("userTableBody");
const userEditModal = document.getElementById("userEditModal");
const userEditForm = document.getElementById("userEditForm");
const editUserId = document.getElementById("editUserId");
const editDisplayName = document.getElementById("editDisplayName");
const editIdNumber = document.getElementById("editIdNumber");
const editPosition = document.getElementById("editPosition");
const editPhone = document.getElementById("editPhone");
const editPhotoURL = document.getElementById("editPhotoURL");
const editAvatarPreview = document.getElementById("editAvatarPreview");
const editEmail = document.getElementById("editEmail");
const closeUserModalBtn = document.getElementById("closeUserModal");

async function loadUserList() {
    if (!userTableBody) return;

    try {
        const querySnapshot = await getDocs(collection(firestore, "users"));
        userTableBody.innerHTML = "";

        if (querySnapshot.empty) {
            userTableBody.innerHTML = `<tr><td colspan="4" style="padding: 10px; text-align: center;">No users found.</td></tr>`;
            return;
        }

        querySnapshot.forEach((docSnapshot) => {
            const userData = docSnapshot.data();
            const userId = docSnapshot.id;

            const displayName = userData.displayName || "N/A";
            const emailVal = userData.email || "N/A";
            const idNumberVal = userData.idnumber || userData.idNumber || "N/A";
            const positionVal = userData.position || "N/A";

            const row = document.createElement("tr");
            row.style.borderBottom = "1px solid var(--border-color)";
            row.style.cursor = "pointer";

            row.innerHTML = `
                <td style="padding: 10px;">${escapeHtml(displayName)}</td>
                <td style="padding: 10px;">${escapeHtml(idNumberVal)}</td>
                <td style="padding: 10px;">${escapeHtml(positionVal)}</td>
                <td style="padding: 10px;">${escapeHtml(emailVal)}</td>
            `;

            row.addEventListener("click", () => {
                if (editUserId) editUserId.value = userId;
                if (editDisplayName) editDisplayName.value = userData.displayName || "";
                if (editIdNumber) editIdNumber.value = userData.idnumber || userData.idNumber || "";
                if (editPosition) editPosition.value = userData.position || "";
                if (editPhone) editPhone.value = userData.phone || "";
                if (editPhotoURL) editPhotoURL.value = userData.photoURL || "";
                if (editEmail) editEmail.value = userData.email || "";

                if (editAvatarPreview) {
                    const photo = userData.photoURL;
                    editAvatarPreview.src = (photo && photo.trim() !== "") ? photo : "default_user.jpg";
                }

                if (userEditModal) {
                    userEditModal.style.display = "flex";
                }
            });

            userTableBody.appendChild(row);
        });
    } catch (error) {
        console.error("Error fetching user list:", error);
        userTableBody.innerHTML = `<tr><td colspan="4" style="padding: 10px; text-align: center; color: #e74c3c;">Failed to load users.</td></tr>`;
    }
}

function initUserModalEvents() {
    if (editPhotoURL && editAvatarPreview) {
        editPhotoURL.addEventListener("input", (e) => {
            const val = e.target.value.trim();
            editAvatarPreview.src = (val !== "") ? val : "default_user.jpg";
        });
    }

    if (closeUserModalBtn) {
        closeUserModalBtn.addEventListener("click", () => {
            if (userEditModal) userEditModal.style.display = "none";
        });
    }

    if (userEditForm) {
        userEditForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const userId = editUserId?.value;
            if (!userId) return;

            const updatedData = {
                displayName: editDisplayName?.value.trim() || "",
                idnumber: editIdNumber?.value.trim() || "",
                position: editPosition?.value.trim() || "",
                phone: editPhone?.value.trim() || "",
                photoURL: editPhotoURL?.value.trim() || ""
            };

            try {
                const userDocRef = doc(firestore, "users", userId);
                await updateDoc(userDocRef, updatedData);

                alert("User updated successfully!");
                if (userEditModal) userEditModal.style.display = "none";
                await loadUserList();
            } catch (error) {
                console.error("Error updating user:", error);
                alert("Failed to update user information.");
            }
        });
    }
}

// ==========================================
// 6. Permissions Matrix & Role Management
// ==========================================
const permissionsTable = document.getElementById("permissionsTable");
const permissionsForm = document.getElementById("permissionsForm");
const newRoleInput = document.getElementById("newRoleInput");
const addRoleBtn = document.getElementById("addRoleBtn");

const DEFAULT_FIXED_ROLES = ["staff", "manager"];

const DEFAULT_NEW_ROLE_PERMISSIONS = {
    profile: 1,
    dashboard: 1,
    activity: 1,
    users: 0,
    permission: 0,
    config: 0
};

const FEATURE_I18N_MAP = {
    profile: "profile",
    dashboard: "dashboard",
    activity: "activity",
    users: "users",
    permission: "permissions",
    config: "config"
};

function isDefaultRole(roleKey) {
    return DEFAULT_FIXED_ROLES.includes(String(roleKey).toLowerCase());
}

function sortRoleKeys(roleKeys) {
    return [...roleKeys].sort((a, b) => {
        const aNorm = a.toLowerCase();
        const bNorm = b.toLowerCase();
        const idxA = DEFAULT_FIXED_ROLES.indexOf(aNorm);
        const idxB = DEFAULT_FIXED_ROLES.indexOf(bNorm);

        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return aNorm.localeCompare(bNorm);
    });
}

async function loadPermissionsMatrix() {
    if (!permissionsTable) return;

    try {
        const rolesRef = ref(rtdb, "roles");
        const snapshot = await get(rolesRef);

        if (snapshot.exists()) {
            const rolesData = snapshot.val();
            const orderedRoleKeys = sortRoleKeys(Object.keys(rolesData));

            const featureSet = new Set();
            orderedRoleKeys.forEach((role) => {
                Object.keys(rolesData[role] || {}).forEach((feature) => {
                    featureSet.add(feature);
                });
            });
            const features = Array.from(featureSet);

            let headerHTML = `<tr><th data-i18n="featureCol">${t("featureCol", "Feature")}</th>`;
            orderedRoleKeys.forEach((role) => {
                const formattedRoleName = role.charAt(0).toUpperCase() + role.slice(1);
                const deleteBtnHTML = isDefaultRole(role)
                    ? ""
                    : `<button type="button" class="delete-role-btn" data-delete-role="${escapeHtml(role)}" style="margin-left: 8px; padding: 2px 8px; font-size: 12px; background: #e74c3c; color: #fff; border: none; border-radius: 4px; cursor: pointer;">${t("deleteRoleBtn", "Delete")}</button>`;

                headerHTML += `<th>${escapeHtml(formattedRoleName)} <span data-i18n="accessSuffix">${t("accessSuffix", "Access")}</span>${deleteBtnHTML}</th>`;
            });
            headerHTML += `</tr>`;

            const thead = permissionsTable.querySelector("thead");
            if (thead) thead.innerHTML = headerHTML;

            let tbodyHTML = "";
            features.forEach((feature) => {
                const i18nKey = FEATURE_I18N_MAP[feature] || feature;
                const fallbackLabel = feature.replace(/_/g, " ");
                const labelText = t(i18nKey, fallbackLabel);

                tbodyHTML += `<tr>`;
                tbodyHTML += `<td data-i18n="${escapeHtml(i18nKey)}">${escapeHtml(labelText)}</td>`;

                orderedRoleKeys.forEach((role) => {
                    const accessVal = rolesData[role][feature] !== undefined ? rolesData[role][feature] : 0;
                    tbodyHTML += `<td>
                        <input type="checkbox" name="role_${escapeHtml(role)}_${escapeHtml(feature)}" value="1" ${accessVal === 1 ? "checked" : ""} />
                    </td>`;
                });

                tbodyHTML += `</tr>`;
            });

            const tbody = document.getElementById("permissionsTableBody");
            if (tbody) tbody.innerHTML = tbodyHTML;
        } else {
            const tbody = document.getElementById("permissionsTableBody");
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="100" class="permissions-loading" style="color: red;">${t("noRolesFound", "No roles node found in Realtime Database.")}</td></tr>`;
            }
        }
    } catch (error) {
        console.error("Error loading permissions matrix:", error);
        const tbody = document.getElementById("permissionsTableBody");
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="100" class="permissions-loading" style="color: red;">${t("failedLoadPermissions", "Failed to load permissions.")}</td></tr>`;
        }
    }
}

function initPermissionsEvents() {
    if (permissionsForm) {
        permissionsForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            try {
                const rolesRef = ref(rtdb, "roles");
                const snapshot = await get(rolesRef);
                if (!snapshot.exists()) return;

                const rolesData = snapshot.val();
                const updatedRoles = {};

                for (const role of Object.keys(rolesData)) {
                    updatedRoles[role] = {};
                    for (const feature of Object.keys(rolesData[role])) {
                        const checkbox = permissionsForm.querySelector(`input[name="role_${role}_${feature}"]`);
                        updatedRoles[role][feature] = checkbox && checkbox.checked ? 1 : 0;
                    }
                }

                await set(rolesRef, updatedRoles);
                alert(t("permissionsUpdatedSuccess", "Permissions matrix updated successfully!"));
            } catch (error) {
                console.error("Error saving permissions:", error);
                alert(t("permissionsUpdateFailed", "Failed to update permissions: ") + error.message);
            }
        });
    }

    if (addRoleBtn && newRoleInput) {
        addRoleBtn.addEventListener("click", async () => {
            const rawName = newRoleInput.value.trim();
            if (!rawName) {
                alert(t("roleNameRequired", "Please enter a position name."));
                newRoleInput.focus();
                return;
            }

            const roleKey = rawName
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "_")
                .replace(/^_+|_+$/g, "");

            if (!roleKey) {
                alert(t("roleNameRequired", "Please enter a position name."));
                return;
            }

            try {
                const singleRoleRef = ref(rtdb, `roles/${roleKey}`);
                const existingSnap = await get(singleRoleRef);

                if (existingSnap.exists()) {
                    alert(t("roleAlreadyExists", "This role already exists."));
                    return;
                }

                const allRolesSnap = await get(ref(rtdb, "roles"));
                const newRolePermissions = { ...DEFAULT_NEW_ROLE_PERMISSIONS };

                if (allRolesSnap.exists()) {
                    const rolesObj = allRolesSnap.val();
                    Object.values(rolesObj).forEach((roleMap) => {
                        Object.keys(roleMap || {}).forEach((feat) => {
                            if (!(feat in newRolePermissions)) {
                                newRolePermissions[feat] = 0;
                            }
                        });
                    });
                }

                await set(singleRoleRef, newRolePermissions);
                newRoleInput.value = "";
                await loadPermissionsMatrix();
                alert(t("roleAddedSuccess", "New role added with default access to Profile, Dashboard, and Activity!"));
            } catch (error) {
                console.error("Error adding new role:", error);
                alert(t("roleAddFailed", "Failed to add new role: ") + error.message);
            }
        });
    }

    if (permissionsTable) {
        permissionsTable.addEventListener("click", async (e) => {
            const deleteBtn = e.target.closest("[data-delete-role]");
            if (!deleteBtn) return;

            const roleToDelete = deleteBtn.getAttribute("data-delete-role");
            if (!roleToDelete) return;

            if (isDefaultRole(roleToDelete)) {
                alert(t("cannotDeleteDefaultRole", "Default roles (Staff and Manager) cannot be deleted."));
                return;
            }

            const displayRole = roleToDelete.charAt(0).toUpperCase() + roleToDelete.slice(1);
            const confirmMsg = t("confirmDeleteRole", 'Delete role "{role}"?').replace("{role}", displayRole);
            if (!window.confirm(confirmMsg)) return;

            try {
                await remove(ref(rtdb, `roles/${roleToDelete}`));
                await loadPermissionsMatrix();
                alert(t("roleDeletedSuccess", 'Role "{role}" deleted.').replace("{role}", displayRole));
            } catch (error) {
                console.error("Error deleting role:", error);
                alert(t("roleDeleteFailed", "Failed to delete role: ") + error.message);
            }
        });
    }
}

// ==========================================
// 7. Locker Configuration Panel
// ==========================================
const configContainer = document.getElementById("configContainer");
let configInitialized = false;

function formatConfigCardTitle(index) {
    return t("lockerConfigCardTitle", `Locker ${index} Config`).replace("{index}", index);
}

function loadConfigPanel() {
    if (!configContainer || configInitialized) return;
    configInitialized = true;
    configContainer.innerHTML = "";

    for (let i = 1; i <= 11; i++) {
        const relayKey = `relay${i}`;
        const relayRef = ref(rtdb, relayKey);

        const card = document.createElement("div");
        card.className = "config-card";

        card.innerHTML = `
            <h3 data-i18n="lockerConfigCardTitle">${formatConfigCardTitle(i)}</h3>
            <div class="config-img-container">
                <img id="config-img-preview-${i}" src="empty.webp" alt="Preview" class="config-img-preview">
            </div>

            <div class="config-form-group">
                <label for="config-name-${i}" data-i18n="configNameLabel">${t("configNameLabel", "Name:")}</label>
                <input type="text" id="config-name-${i}">
            </div>

            <div class="config-form-group">
                <label for="config-image-${i}" data-i18n="configImageUrlLabel">${t("configImageUrlLabel", "Image URL:")}</label>
                <input type="text" id="config-image-${i}" data-i18n-placeholder="configImageUrlPlaceholder" placeholder="${t("configImageUrlPlaceholder", "Paste image link...")}">
            </div>

            <div class="config-form-row">
                <div class="config-form-group">
                    <label for="config-qty-${i}" data-i18n="configQuantityLabel">${t("configQuantityLabel", "Quantity:")}</label>
                    <input type="number" id="config-qty-${i}" min="0">
                </div>

                <div class="config-form-group">
                    <label for="config-limit-${i}" data-i18n="configLimitLabel">${t("configLimitLabel", "Limit (Max):")}</label>
                    <input type="number" id="config-limit-${i}" min="1" value="10">
                </div>
            </div>

            <div class="config-form-row">
                <div class="config-form-group">
                    <label for="config-state-${i}" data-i18n="configStateLabel">${t("configStateLabel", "State (0 or 1):")}</label>
                    <input type="number" id="config-state-${i}" min="0" max="1">
                </div>

                <div class="config-form-group">
                    <label for="config-sensor-${i}" data-i18n="configSensorLabel">${t("configSensorLabel", "Sensor (0 or 1):")}</label>
                    <input type="number" id="config-sensor-${i}" min="0" max="1" data-i18n-placeholder="configSensorPlaceholder" placeholder="${t("configSensorPlaceholder", "0 = Closed, 1 = Open")}">
                </div>
            </div>

            <div class="config-form-group">
                <label for="config-status-mode-${i}" data-i18n="configStatusModeLabel">${t("configStatusModeLabel", "Status Mode:")}</label>
                <select id="config-status-mode-${i}" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 6px; background: var(--panel-color); color: var(--text-color); font-size: 0.9rem; outline: none;">
                    <option value="AUTO" data-i18n="configStatusAutoOption">${t("configStatusAutoOption", "Auto (READY / EMPTY)")}</option>
                    <option value="INACTIVE" data-i18n="configStatusInactiveOption">${t("configStatusInactiveOption", "INACTIVE")}</option>
                </select>
            </div>

            <div class="config-form-group">
                <label for="config-status-${i}" data-i18n="configCurrentStatusLabel">${t("configCurrentStatusLabel", "Current Status (Read-only):")}</label>
                <input type="text" id="config-status-${i}" readonly class="config-readonly">
            </div>

            <button id="config-save-${i}" class="config-save-btn" data-i18n="configSaveBtn">${t("configSaveBtn", "Save Changes")}</button>
        `;

        card.dataset.lockerIndex = String(i);
        configContainer.appendChild(card);

        const nameInput = document.getElementById(`config-name-${i}`);
        const imageInput = document.getElementById(`config-image-${i}`);
        const qtyInput = document.getElementById(`config-qty-${i}`);
        const limitInput = document.getElementById(`config-limit-${i}`);
        const stateInput = document.getElementById(`config-state-${i}`);
        const sensorInput = document.getElementById(`config-sensor-${i}`);
        const statusModeSelect = document.getElementById(`config-status-mode-${i}`);
        const statusInput = document.getElementById(`config-status-${i}`);
        const imgPreview = document.getElementById(`config-img-preview-${i}`);
        const saveBtn = document.getElementById(`config-save-${i}`);

        onValue(relayRef, (snapshot) => {
            if (snapshot.exists()) {
                const val = snapshot.val();
                const name = val.name || `Locker ${i}`;
                const imageUrl = val.imageUrl || "";
                const quantity = val.quantity !== undefined ? val.quantity : 0;
                const limit = val.limit !== undefined ? val.limit : 10;
                const state = val.state !== undefined ? val.state : 0;
                const sensor = val.sensor !== undefined ? (Number(val.sensor) === 1 ? 1 : 0) : 0;
                const isInactive = typeof val.status === "string" && val.status.trim().toUpperCase() === "INACTIVE";
                const status = isInactive ? "INACTIVE" : (quantity > 0 ? "READY" : "EMPTY");

                if (document.activeElement !== nameInput) nameInput.value = name;
                if (document.activeElement !== imageInput) {
                    imageInput.value = imageUrl;
                    imgPreview.src = imageUrl ? imageUrl : "empty.webp";
                }
                if (document.activeElement !== limitInput) {
                    limitInput.value = limit;
                    qtyInput.max = limit;
                }
                if (document.activeElement !== qtyInput) qtyInput.value = quantity;
                if (document.activeElement !== stateInput) stateInput.value = state;
                if (document.activeElement !== sensorInput) sensorInput.value = sensor;
                if (document.activeElement !== statusModeSelect) {
                    statusModeSelect.value = isInactive ? "INACTIVE" : "AUTO";
                }
                statusInput.value = status;
            } else {
                set(relayRef, {
                    name: `Locker ${i}`,
                    imageUrl: "",
                    quantity: 0,
                    limit: 10,
                    state: 0,
                    sensor: 0,
                    status: "EMPTY"
                }).catch((err) => {
                    console.error(`Failed to initialize ${relayKey}:`, err);
                });
            }
        });

        imageInput?.addEventListener("input", (e) => {
            const url = e.target.value.trim();
            if (imgPreview) imgPreview.src = url !== "" ? url : "empty.webp";
        });

        function updateStatusPreview() {
            const parsedLimit = Math.max(1, parseInt(limitInput?.value, 10) || 1);
            if (qtyInput) qtyInput.max = parsedLimit;

            let qty = parseInt(qtyInput?.value, 10) || 0;
            if (qty > parsedLimit) {
                qty = parsedLimit;
                if (qtyInput) qtyInput.value = qty;
            }

            if (statusInput) {
                statusInput.value = statusModeSelect?.value === "INACTIVE"
                    ? "INACTIVE"
                    : (qty > 0 ? "READY" : "EMPTY");
            }
        }

        limitInput?.addEventListener("input", updateStatusPreview);
        statusModeSelect?.addEventListener("change", updateStatusPreview);
        qtyInput?.addEventListener("input", updateStatusPreview);

        saveBtn?.addEventListener("click", async () => {
            const newName = nameInput?.value.trim() || `Locker ${i}`;
            const newImage = imageInput?.value.trim() || "";
            const newLimit = Math.max(1, parseInt(limitInput?.value, 10) || 1);
            let newQty = Math.max(0, parseInt(qtyInput?.value, 10) || 0);
            if (newQty > newLimit) newQty = newLimit;

            const newState = parseInt(stateInput?.value, 10) === 1 ? 1 : 0;
            const newSensor = parseInt(sensorInput?.value, 10) === 1 ? 1 : 0;
            const calculatedStatus = statusModeSelect?.value === "INACTIVE"
                ? "INACTIVE"
                : (newQty > 0 ? "READY" : "EMPTY");

            const payload = {
                name: newName,
                imageUrl: newImage,
                quantity: newQty,
                limit: newLimit,
                state: newState,
                sensor: newSensor,
                status: calculatedStatus
            };

            try {
                await set(relayRef, payload);
                const msg = t("configSavedSuccess", "{name} configuration saved successfully!").replace("{name}", newName);
                alert(msg);
            } catch (error) {
                console.error("Error saving config:", error);
                alert(t("configSaveFailed", "Failed to save configuration."));
            }
        });
    }
}

// ==========================================
// 8. ESP32 Bottom-Right Toast Notifications
// ==========================================
const toastContainer = document.getElementById("espToastContainer");
const activeStateToasts = new Map();
const activeSensorToasts = new Map();
let espWatchersInitialized = false;

function formatStateMessage(status, lockerName) {
    if (status === "waiting") {
        return t("waitingLockerOpen", "Please wait for {locker} to open...").replace("{locker}", lockerName);
    }
    return t("lockerOpenedSuccess", "{locker} successfully opened!").replace("{locker}", lockerName);
}

function renderStateToast(relayKey, status, lockerName) {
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

        toastEl.querySelector(".esp-toast-close")?.addEventListener("click", () => {
            activeStateToasts.delete(relayKey);
            toastEl.remove();
        });

        toastContainer.appendChild(toastEl);
    }

    const iconEl = toastEl.querySelector(".esp-toast-icon");
    const msgEl = toastEl.querySelector(".esp-toast-message");
    const closeBtn = toastEl.querySelector(".esp-toast-close");

    if (msgEl) msgEl.textContent = formatStateMessage(status, lockerName);

    if (status === "waiting") {
        toastEl.classList.remove("is-opened");
        if (iconEl) iconEl.innerHTML = `<span class="esp-toast-spinner"></span>`;
        if (closeBtn) closeBtn.style.display = "none";
    } else {
        toastEl.classList.add("is-opened");
        if (iconEl) iconEl.innerHTML = `<i class='uil uil-check-circle esp-toast-check'></i>`;
        if (closeBtn) closeBtn.style.display = "inline-block";
    }
}

function showSensorWarningToast(relayKey, lockerName) {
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

    const titleEl = toastEl.querySelector(".esp-toast-title");
    const msgEl = toastEl.querySelector(".esp-toast-message");
    if (titleEl) titleEl.textContent = t("doorNotClosedTitle", "Door Open Warning");
    if (msgEl) {
        msgEl.textContent = t(
            "doorNotClosedWarning",
            "{locker} is not closed properly! Please push the door firmly until it locks."
        ).replace("{locker}", lockerName);
    }
}

function hideSensorWarningToast(relayKey) {
    activeSensorToasts.delete(relayKey);
    document.getElementById(`esp-sensor-toast-${relayKey}`)?.remove();
}

function initEspStateWatchers() {
    if (!toastContainer || espWatchersInitialized) return;
    espWatchersInitialized = true;

    for (let i = 1; i <= 11; i++) {
        const relayKey = `relay${i}`;
        const relayRef = ref(rtdb, relayKey);
        let prevState = null;

        onValue(relayRef, (snapshot) => {
            if (!snapshot.exists()) return;

            const val = snapshot.val();
            const currentState = Number(val.state) === 1 ? 1 : 0;
            const currentSensor = Number(val.sensor) === 1 ? 1 : 0;
            const lockerName = (val.name && String(val.name).trim()) || `Locker ${i}`;

            if (currentState === 1) {
                renderStateToast(relayKey, "waiting", lockerName);
            } else if (prevState === 1 && currentState === 0) {
                renderStateToast(relayKey, "opened", lockerName);
            }
            prevState = currentState;

            if (currentSensor === 1) {
                showSensorWarningToast(relayKey, lockerName);
            } else {
                hideSensorWarningToast(relayKey);
            }
        });
    }
}

// ==========================================
// 9. Global Lifecycle & Language Hooks
// ==========================================
function onUserReady() {
    initializeDashboard();
    initializeLogs();
    loadUserList();
    loadPermissionsMatrix();
    loadConfigPanel();
}

window.addEventListener("languageChanged", () => {
    applyTranslations();
    cardRefreshers.forEach((refreshFn) => refreshFn());
    updateLogToolbarLabels();
    renderFilteredLogs();

    configContainer?.querySelectorAll(".config-card").forEach((card) => {
        const idx = card.dataset.lockerIndex;
        const h3 = card.querySelector("h3");
        if (idx && h3) {
            h3.textContent = formatConfigCardTitle(idx);
        }
    });

    activeStateToasts.forEach(({ status, lockerName }, relayKey) => {
        renderStateToast(relayKey, status, lockerName);
    });
    activeSensorToasts.forEach(({ lockerName }, relayKey) => {
        showSensorWarningToast(relayKey, lockerName);
    });

    if (auth.currentUser) {
        loadPermissionsMatrix();
    }
});

initSettingsAndSidebar();
initAuthAndProfile();
initUserModalEvents();
initPermissionsEvents();
initEspStateWatchers();

if (auth.currentUser) {
    onUserReady();
}

window.addEventListener("userAuthenticated", onUserReady);