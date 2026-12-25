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

        // Profile View & Active Loans
        yourProfile: "Your Profile",
        usernameLabel: "Username:",
        emailLabel: "Email:",
        idNumberLabel: "ID Number:",
        positionLabel: "Position:",
        borrowedToolsTitle: "Currently Borrowed Tools",
        noBorrowedTools: "You have no borrowed tools right now.",
        invalidReturnQty: "Please enter a valid quantity between 1 and {qty}.",
        returnFailed: "Failed to return tool. Please try again.",

        // Locker Cards & Actions
        number: "Locker Number",
        turn: "Turn",
        status: "Status",
        quantity: "Quantity",
        borrow: "Borrow",
        return: "Return",
        detail: "Detail",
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

        // Detail Modal
        detailModalTitle: "Locker Detail",
        inUse: "In use",
        noneInUse: "None",
        specs: "Specs",
        whitelist: "Whitelist",
        whitelistAllUsers: "All users (no restriction)",
        whitelistAccessDenied: "You do not have permission to use {locker}. Contact an admin to be whitelisted.",
        yesBtn: "Yes",

        // Activity Logs
        allLogs: "All",
        borrowLogs: "Borrow",
        returnLogs: "Return",
        myLogs: "My Logs",
        filterLogsPlaceholder: "Filter by locker, user, or date",
        remaining: "Remaining",
        byUser: "by",
        justNow: "Just now",
        noLogsFound: "No history logs found.",
        noMatchingLogs: "No matching logs for the current filter.",
        failedLoadLogs: "Unable to load activity logs.",
        exportCsv: "Export CSV",
        prevPage: "Prev",
        nextPage: "Next",
        pageOf: "Page {page} of {total}",
        loadMoreLogs: "Load Older (+100)",
        confirmClearFilteredLogs: "CSV exported ({count} matching rows). Delete ALL activity logs in Firebase anyway? Unexported logs will be lost.",
        confirmClearAllLogs: "CSV exported ({count} rows). Clear all activity logs in Firebase?",
        exportClearLogsFailed: "Exported or failed while clearing activity logs.",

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
        noRolesFound: "No roles node found in Realtime Database.",
        failedLoadPermissions: "Failed to load permissions.",
        savePermissions: "Save Permission Changes",
        permissionsUpdatedSuccess: "Permissions matrix updated successfully!",
        permissionsUpdateFailed: "Failed to update permissions: ",
        deleteRoleBtn: "Delete",
        confirmDeleteRole: "Delete role \"{role}\"?",
        cannotDeleteDefaultRole: "Default roles (Staff and Manager) cannot be deleted.",
        roleDeletedSuccess: "Role \"{role}\" deleted.",
        roleDeleteFailed: "Failed to delete role: ",
        addNewRoleBtn: "Add New Role",
        newRolePlaceholder: "New position...",
        roleNameRequired: "Please enter a position name.",
        roleAlreadyExists: "This role already exists.",
        roleAddedSuccess: "New role added with default access to Profile, Dashboard, and Activity!",
        roleAddFailed: "Failed to add new role: ",

        // Locker Config View
        configViewTitle: "Locker Configuration",
        configViewDescription: "Manage locker names, image URLs, quantities, and operational states.",
        lockerConfigCardTitle: "Locker {index} Config",
        configNameLabel: "Name:",
        configInfoLabel: "Tool Info / Specs:",
        configInfoPlaceholder: "Enter tool specifications (press Enter for new lines)...",
        configWhitelistLabel: "Whitelist (Emails):",
        configWhitelistPlaceholder: "Leave empty for all users, or enter emails (one per line / comma-separated)...",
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
        waitingLockerOpen: "Please wait for {locker} to open...",
        lockerOpenedSuccess: "{locker} successfully opened!",
        doorNotClosedTitle: "Door Open Warning",
        doorNotClosedWarning: "locker is not closed properly! Please push the door firmly until it locks.",

        // QR Login & Device Pairing
        qrOrLoginWith: "OR",
        qrScanHint: "Scan this QR code with your logged-in device",
        qrWaiting: "Waiting for scan...",
        qrNewCodeBtn: "New QR Code",
        qrInitFailed: "Unable to initialize QR session.",
        qrExpired: "QR code expired. Click 'New QR Code'.",
        qrApprovedSigningIn: "Approved! Signing in...",
        qrScanOtherDeviceBtn: "Scan QR to Login Another Device",
        qrStopCameraBtn: "Stop Camera",
        qrLoginFirstAlert: "Please log in on this device first.",
        qrInvalidCodeAlert: "Invalid QR login code.",
        qrPairedSuccessAlert: "Device paired successfully!",
        qrHttpsRequiredAlert: "Camera requires HTTPS rather than plain HTTP.",
        qrCameraStartFailedAlert: "Unable to start camera: ",
        qrSignInFailedAlert: "QR sign-in failed: ",

        // Auth & Warning Modals
        loginModalTitle: "Login Account",
        enterEmailPlaceholder: "Enter Your Email",
        enterPasswordPlaceholder: "Enter Your Password",
        loginBtn: "Login",
        forgotPasswordBtn: "Forgot password?",
        enterEmailFirstAlert: "Please enter your email address first.",
        passwordResetSentAlert: "Password reset email sent to ",
        noAccountPrompt: "Don't have an account?",
        registerHereLink: "Register Here",
        registerModalTitle: "Create Account",
        enterUsernamePlaceholder: "Enter Your Username",
        enterPhonePlaceholder: "Enter Your Phone Number",
        registerBtn: "Register",
        haveAccountPrompt: "Already have an account?",
        loginHereLink: "Login Here",
        accessDeniedTitle: "Access Denied",
        accessDeniedMessage: "You do not have permission to access this section.",
        okBtn: "OK"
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

        // Profile View & Active Loans
        yourProfile: "Thông tin cá nhân",
        usernameLabel: "Tên:",
        emailLabel: "Email:",
        idNumberLabel: "Mã ID:",
        positionLabel: "Vị trí:",
        borrowedToolsTitle: "Dụng cụ đang mượn",
        noBorrowedTools: "Bạn hiện không có dụng cụ nào đang mượn.",
        invalidReturnQty: "Vui lòng nhập số lượng hợp lệ từ 1 đến {qty}.",
        returnFailed: "Trả dụng cụ thất bại. Vui lòng thử lại.",

        // Locker Cards & Actions
        number: "Số ô tủ",
        turn: "Trạng thái bật",
        status: "Tình trạng",
        quantity: "Số lượng",
        borrow: "Mượn",
        return: "Trả",
        detail: "Chi tiết",
        ready: "SẴN SÀNG",
        empty: "TRỐNG",
        inactive: "NGƯNG HOẠT ĐỘNG",
        offline: "Ngoại tuyến",
        onState: "BẬT (1)",
        offState: "TẮT (0)",
        cannotBorrowEmpty: "Không thể mượn {locker}: Số lượng đang bằng 0 (TRỐNG).",
        promptBorrowQty: "Nhập số lượng muốn mượn {locker} (Có sẵn: {qty}):",
        cannotReturnFull: "Không thể trả {locker}: Tủ đã đầy ({qty}/{limit}).",
        promptReturnQty: "Nhập số lượng muốn trả {locker} (Còn trống: {space}):",

        // Detail Modal
        detailModalTitle: "Chi tiết tủ khoá",
        inUse: "Đang mượn",
        noneInUse: "Không có",
        specs: "Thông số",
        whitelist: "Danh sách cho phép",
        whitelistAllUsers: "Tất cả người dùng",
        whitelistAccessDenied: "Bạn không có quyền sử dụng tủ chứa {locker}. Hãy liên hệ quản trị viên để được thêm vào danh sách cho phép.",
        yesBtn: "Đồng ý",

        // Activity Logs
        allLogs: "Tất cả",
        borrowLogs: "Mượn",
        returnLogs: "Trả",
        myLogs: "Của tôi",
        filterLogsPlaceholder: "Lọc từ khoá theo tủ, người dùng hoặc ngày",
        remaining: "Còn lại",
        byUser: "bởi",
        justNow: "Vừa xong",
        noLogsFound: "Không tìm thấy nhật ký nào.",
        noMatchingLogs: "Không có nhật ký khớp với bộ lọc hiện tại.",
        failedLoadLogs: "Không thể tải nhật ký hoạt động.",
        exportCsv: "Xuất file CSV",
        prevPage: "Trước",
        nextPage: "Sau",
        pageOf: "Trang {page} / {total}",
        loadMoreLogs: "Tải cũ hơn (+100)",
        confirmClearFilteredLogs: "Đã xuất CSV ({count} dòng khớp). Vẫn muốn xóa TẤT CẢ nhật ký trên Firebase? Các nhật ký chưa xuất sẽ bị mất.",
        confirmClearAllLogs: "Đã xuất CSV ({count} dòng). Xóa tất cả nhật ký trên Firebase?",
        exportClearLogsFailed: "Đã xuất nhưng xảy ra lỗi khi xóa nhật ký hoạt động.",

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
        noRolesFound: "Không tìm thấy nút roles trong Realtime Database.",
        failedLoadPermissions: "Không thể tải bảng phân quyền.",
        savePermissions: "Lưu thay đổi phân quyền",
        permissionsUpdatedSuccess: "Cập nhật bảng phân quyền thành công!",
        permissionsUpdateFailed: "Cập nhật phân quyền thất bại: ",
        deleteRoleBtn: "Xóa",
        confirmDeleteRole: "Xóa vị trí \"{role}\"?",
        cannotDeleteDefaultRole: "Không thể xóa vị trí mặc định (Staff và Manager).",
        roleDeletedSuccess: "Đã xóa vị trí \"{role}\".",
        roleDeleteFailed: "Xóa vị trí thất bại: ",
        addNewRoleBtn: "Thêm vị trí",
        newRolePlaceholder: "Vị trí mới...",
        roleNameRequired: "Vui lòng nhập tên vị trí.",
        roleAlreadyExists: "Vị trí này đã tồn tại.",
        roleAddedSuccess: "Đã thêm vị trí mới với quyền mặc định cho Hồ sơ, Bảng điều khiển và Nhật ký!",
        roleAddFailed: "Thêm vị trí mới thất bại: ",

        // Locker Config View
        configViewTitle: "Tuỳ chỉnh trạng thái tủ",
        configViewDescription: "Quản lý tên ngăn tủ, liên kết ảnh, số lượng và trạng thái hoạt động.",
        lockerConfigCardTitle: "Tuỳ chỉnh tủ {index}",
        configNameLabel: "Tên:",
        configInfoLabel: "Thông số dụng cụ:",
        configInfoPlaceholder: "Nhập thông số dụng cụ (nhấn Enter để xuống dòng)...",
        configWhitelistLabel: "Danh sách cho phép (Email):",
        configWhitelistPlaceholder: "Để trống cho mọi người, hoặc nhập email (mỗi dòng / cách nhau dấu phẩy)...",
        configImageUrlLabel: "Liên kết ảnh:",
        configImageUrlPlaceholder: "Dán liên kết ảnh...",
        configQuantityLabel: "Số lượng:",
        configLimitLabel: "Giới hạn:",
        configStateLabel: "Trạng thái:",
        configSensorLabel: "Cảm biến:",
        configSensorPlaceholder: "0 = Đóng, 1 = Mở",
        configStatusModeLabel: "Chế độ trạng thái:",
        configStatusAutoOption: "Tự động (READY / EMPTY)",
        configStatusInactiveOption: "INACTIVE",
        configCurrentStatusLabel: "Trạng thái hiện tại (Không chỉnh sửa):",
        configSaveBtn: "Lưu thay đổi",
        configSavedSuccess: "Đã lưu cấu hình {name} thành công!",
        configSaveFailed: "Lưu cấu hình thất bại.",
        waitingLockerOpen: "Vui lòng chờ hệ thống mở ô chứa {locker}...",
        lockerOpenedSuccess: "Đã mở {locker} thành công!",
        doorNotClosedTitle: "Cảnh báo cửa chưa đóng chặt",
        doorNotClosedWarning: "Tủ chứa chưa được đóng chặt! Vui lòng đẩy cửa vào cho đến khi khóa chốt.",

        // QR Login & Device Pairing
        qrOrLoginWith: "HOẶC",
        qrScanHint: "Quét mã QR này bằng điện thoại đã đăng nhập",
        qrWaiting: "Đang chờ quét mã...",
        qrNewCodeBtn: "Tạo mã QR mới",
        qrInitFailed: "Không thể khởi tạo phiên đăng nhập QR.",
        qrExpired: "Mã QR đã hết hạn. Nhấn 'Tạo mã QR mới'.",
        qrApprovedSigningIn: "Đã xác nhận! Đang đăng nhập...",
        qrScanOtherDeviceBtn: "Quét QR để đăng nhập thiết bị khác",
        qrStopCameraBtn: "Tắt camera",
        qrLoginFirstAlert: "Vui lòng đăng nhập trên thiết bị này trước.",
        qrInvalidCodeAlert: "Mã QR đăng nhập không hợp lệ.",
        qrPairedSuccessAlert: "Ghép nối thiết bị thành công!",
        qrHttpsRequiredAlert: "Camera yêu cầu kết nối HTTPS thay vì HTTP thường.",
        qrCameraStartFailedAlert: "Không thể mở camera: ",
        qrSignInFailedAlert: "Đăng nhập QR thất bại: ",

        // Auth & Warning Modals
        loginModalTitle: "Đăng nhập tài khoản",
        enterEmailPlaceholder: "Nhập email của bạn",
        enterPasswordPlaceholder: "Nhập mật khẩu của bạn",
        loginBtn: "Đăng nhập",
        forgotPasswordBtn: "Quên mật khẩu?",
        enterEmailFirstAlert: "Vui lòng nhập địa chỉ email trước.",
        passwordResetSentAlert: "Đã gửi email đặt lại mật khẩu tới ",
        noAccountPrompt: "Chưa có tài khoản?",
        registerHereLink: "Đăng ký tại đây",
        registerModalTitle: "Tạo tài khoản mới",
        enterUsernamePlaceholder: "Nhập tên người dùng",
        enterPhonePlaceholder: "Nhập số điện thoại",
        registerBtn: "Đăng ký",
        haveAccountPrompt: "Đã có tài khoản?",
        loginHereLink: "Đăng nhập tại đây",
        accessDeniedTitle: "Truy cập bị từ chối",
        accessDeniedMessage: "Bạn không có quyền truy cập vào mục này.",
        okBtn: "Đồng ý"
    }
};

window.TRANSLATIONS = TRANSLATIONS;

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

document.addEventListener("DOMContentLoaded", () => {
    applyTranslations();
});