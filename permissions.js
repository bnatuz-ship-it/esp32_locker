// Import Firebase modules (version 13.2.0)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getDatabase, ref, get, set, remove } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const rtdb = getDatabase(app);

const permissionsTable = document.getElementById("permissionsTable");
const permissionsForm = document.getElementById("permissionsForm");
const newRoleInput = document.getElementById("newRoleInput");
const addRoleBtn = document.getElementById("addRoleBtn");

// Fixed default roles that cannot be deleted
const DEFAULT_FIXED_ROLES = ["staff", "manager"];

// Default permissions for newly created roles
const DEFAULT_NEW_ROLE_PERMISSIONS = {
    profile: 1,
    dashboard: 1,
    activity: 1,
    users: 0,
    permission: 0,
    config: 0
};

// Map Firebase feature keys -> existing sidebar i18n keys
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

// ==========================================
// 1. Load and Render Dynamic Roles Matrix
// ==========================================
async function loadPermissionsMatrix() {
    if (!permissionsTable) return;

    try {
        const rolesRef = ref(rtdb, "roles");
        const snapshot = await get(rolesRef);

        if (snapshot.exists()) {
            const rolesData = snapshot.val(); // Contains { staff: {...}, manager: {...}, etc. }
            const orderedRoleKeys = sortRoleKeys(Object.keys(rolesData));

            // Collect all unique feature keys across all roles
            const featureSet = new Set();
            orderedRoleKeys.forEach(role => {
                Object.keys(rolesData[role] || {}).forEach(feature => {
                    featureSet.add(feature);
                });
            });
            const features = Array.from(featureSet);

            // Build Table Header Dynamically (role names stay fixed; custom roles get Delete button)
            let headerHTML = `<tr><th data-i18n="featureCol">${t("featureCol", "Feature")}</th>`;
            orderedRoleKeys.forEach(role => {
                const formattedRoleName = role.charAt(0).toUpperCase() + role.slice(1);
                const deleteBtnHTML = isDefaultRole(role)
                    ? ""
                    : `<button type="button" class="delete-role-btn" data-delete-role="${role}" style="margin-left: 8px; padding: 2px 8px; font-size: 12px; background: #e74c3c; color: #fff; border: none; border-radius: 4px; cursor: pointer;">${t("deleteRoleBtn", "Delete")}</button>`;

                headerHTML += `<th>${formattedRoleName} <span data-i18n="accessSuffix">${t("accessSuffix", "Access")}</span>${deleteBtnHTML}</th>`;
            });
            headerHTML += `</tr>`;

            const thead = permissionsTable.querySelector("thead");
            if (thead) thead.innerHTML = headerHTML;

            // Build Table Body Dynamically using the sidebar's i18n keys
            let tbodyHTML = "";
            features.forEach(feature => {
                const i18nKey = FEATURE_I18N_MAP[feature] || feature;
                const fallbackLabel = feature.replace(/_/g, " ");
                const labelText = t(i18nKey, fallbackLabel);

                tbodyHTML += `<tr>`;
                tbodyHTML += `<td data-i18n="${i18nKey}">${labelText}</td>`;

                orderedRoleKeys.forEach(role => {
                    const accessVal = rolesData[role][feature] !== undefined ? rolesData[role][feature] : 0;
                    tbodyHTML += `<td>
                        <input type="checkbox" name="role_${role}_${feature}" value="1" ${accessVal === 1 ? 'checked' : ''} />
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

// ==========================================
// 2. Save Updated Permissions Handler
// ==========================================
if (permissionsForm) {
    permissionsForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        try {
            const rolesRef = ref(rtdb, "roles");
            const snapshot = await get(rolesRef);

            if (!snapshot.exists()) return;

            const rolesData = snapshot.val();
            const updatedRoles = {};

            // Reconstruct the nested object dynamically from checkbox states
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

// ==========================================
// 3. Add New Custom Role Handler
// ==========================================
if (addRoleBtn && newRoleInput) {
    addRoleBtn.addEventListener("click", async () => {
        const rawName = newRoleInput.value.trim();
        if (!rawName) {
            alert(t("roleNameRequired", "Please enter a position name."));
            newRoleInput.focus();
            return;
        }

        // Normalize key for Firebase Realtime Database (e.g. "Supervisor" -> "supervisor")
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

            // Include any extra feature keys existing in roles/ while keeping Profile, Dashboard, Activity = 1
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

// ==========================================
// 4. Delete Custom Role Handler
// ==========================================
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

// ==========================================
// 5. Lifecycle & Language Change Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    if (auth.currentUser) {
        loadPermissionsMatrix();
    }
});

if (auth.currentUser) {
    loadPermissionsMatrix();
}

window.addEventListener("userAuthenticated", () => {
    loadPermissionsMatrix();
});