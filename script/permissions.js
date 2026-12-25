import { ref, get, set, remove } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { auth, rtdb, RTDB_PATHS } from "./firebase-init.js";
import { t } from "./i18n.js";

// ==========================================
// DOM References & Config
// ==========================================
const permissionsTable = document.getElementById("permissionsTable");
const permissionsForm = document.getElementById("permissionsForm");
const newRoleInput = document.getElementById("newRoleInput");
const addRoleBtn = document.getElementById("addRoleBtn");

const DEFAULT_FIXED_ROLES = ["staff", "manager"];
const ORDERED_FEATURES = [
    "profile",
    "dashboard",
    "activity",
    "users",
    "permission",
    "config",
    "export"
];
const DEFAULT_NEW_ROLE_PERMISSIONS = {
    profile: 1,
    dashboard: 0,
    activity: 0,
    users: 0,
    permission: 0,
    config: 0,
    export: 0
};
const FEATURE_I18N_MAP = {
    profile: "profile",
    dashboard: "dashboard",
    activity: "activity",
    users: "users",
    permission: "permissions",
    config: "config",
    export: "perm_export"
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

function buildOrderedFeatures(rolesData) {
    const featureSet = new Set(ORDERED_FEATURES);
    Object.values(rolesData || {}).forEach((roleMap) => {
        Object.keys(roleMap || {}).forEach((feat) => featureSet.add(feat));
    });

    return Array.from(featureSet).sort((a, b) => {
        const idxA = ORDERED_FEATURES.indexOf(a);
        const idxB = ORDERED_FEATURES.indexOf(b);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b);
    });
}

// ==========================================
// Matrix Load, Save, Add & Delete
// ==========================================
async function loadPermissionsMatrix() {
    if (!permissionsTable) return;
    const tbody = document.getElementById("permissionsTableBody");

    try {
        const snapshot = await get(ref(rtdb, RTDB_PATHS.roles));
        if (!snapshot.exists()) {
            if (tbody) tbody.innerHTML = `<tr><td colspan="100" class="permissions-loading" style="color: red;">${t("noRolesFound", "No roles node found in Realtime Database.")}</td></tr>`;
            return;
        }

        const rolesData = snapshot.val();
        const orderedRoleKeys = sortRoleKeys(Object.keys(rolesData));
        const features = buildOrderedFeatures(rolesData);

        let headerHTML = `<tr><th data-i18n="featureCol">${t("featureCol", "Feature")}</th>`;
        orderedRoleKeys.forEach((role) => {
            const formattedRoleName = role.charAt(0).toUpperCase() + role.slice(1);
            const deleteBtnHTML = isDefaultRole(role)
                ? ""
                : `<button type="button" class="delete-role-btn" data-delete-role="${role}">${t("deleteRoleBtn", "Delete")}</button>`;
            headerHTML += `<th>${formattedRoleName} <span data-i18n="accessSuffix">${t("accessSuffix", "Access")}</span>${deleteBtnHTML}</th>`;
        });
        headerHTML += `</tr>`;

        const thead = permissionsTable.querySelector("thead");
        if (thead) thead.innerHTML = headerHTML;

        let tbodyHTML = "";
        features.forEach((feature) => {
            const i18nKey = FEATURE_I18N_MAP[feature] || feature;
            const fallbackLabel = feature === "export" ? "Export Logs" : feature.replace(/_/g, " ");
            const labelText = t(i18nKey, fallbackLabel);
            tbodyHTML += `<tr><td data-i18n="${i18nKey}">${labelText}</td>`;
            orderedRoleKeys.forEach((role) => {
                const accessVal = Number(rolesData[role]?.[feature]) === 1 ? 1 : 0;
                tbodyHTML += `<td><input type="checkbox" name="role_${role}_${feature}" value="1" ${accessVal === 1 ? "checked" : ""} /></td>`;
            });
            tbodyHTML += `</tr>`;
        });
        if (tbody) tbody.innerHTML = tbodyHTML;
    } catch (error) {
        console.error("Error loading permissions matrix:", error);
        if (tbody) tbody.innerHTML = `<tr><td colspan="100" class="permissions-loading" style="color: red;">${t("failedLoadPermissions", "Failed to load permissions.")}</td></tr>`;
    }
}

permissionsForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const rolesRef = ref(rtdb, RTDB_PATHS.roles);
        const snapshot = await get(rolesRef);
        if (!snapshot.exists()) return;

        const rolesData = snapshot.val();
        const features = buildOrderedFeatures(rolesData);
        const updatedRoles = {};

        for (const role of Object.keys(rolesData)) {
            updatedRoles[role] = {};
            for (const feature of features) {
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

addRoleBtn?.addEventListener("click", async () => {
    const rawName = newRoleInput?.value.trim();
    if (!rawName) {
        alert(t("roleNameRequired", "Please enter a position name."));
        newRoleInput?.focus();
        return;
    }

    const roleKey = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (!roleKey) return;

    try {
        const singleRoleRef = ref(rtdb, `${RTDB_PATHS.roles}/${roleKey}`);
        if ((await get(singleRoleRef)).exists()) {
            alert(t("roleAlreadyExists", "This role already exists."));
            return;
        }

        const allRolesSnap = await get(ref(rtdb, RTDB_PATHS.roles));
        const newRolePermissions = { ...DEFAULT_NEW_ROLE_PERMISSIONS };
        if (allRolesSnap.exists()) {
            Object.values(allRolesSnap.val()).forEach((roleMap) => {
                Object.keys(roleMap || {}).forEach((feat) => {
                    if (!(feat in newRolePermissions)) newRolePermissions[feat] = 0;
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

permissionsTable?.addEventListener("click", async (e) => {
    const deleteBtn = e.target.closest("[data-delete-role]");
    if (!deleteBtn) return;

    const roleToDelete = deleteBtn.getAttribute("data-delete-role");
    if (!roleToDelete || isDefaultRole(roleToDelete)) return;

    const displayRole = roleToDelete.charAt(0).toUpperCase() + roleToDelete.slice(1);
    if (!window.confirm(t("confirmDeleteRole", 'Delete role "{role}"?').replace("{role}", displayRole))) return;

    try {
        await remove(ref(rtdb, `${RTDB_PATHS.roles}/${roleToDelete}`));
        await loadPermissionsMatrix();
        alert(t("roleDeletedSuccess", 'Role "{role}" deleted.').replace("{role}", displayRole));
    } catch (error) {
        console.error("Error deleting role:", error);
        alert(t("roleDeleteFailed", "Failed to delete role: ") + error.message);
    }
});

// ==========================================
// Lifecycle Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    if (auth.currentUser) loadPermissionsMatrix();
});
if (auth.currentUser) loadPermissionsMatrix();
window.addEventListener("userAuthenticated", loadPermissionsMatrix);