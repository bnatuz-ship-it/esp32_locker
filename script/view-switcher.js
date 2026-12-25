import { ref, get } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { auth, db, rtdb, FIRESTORE_COLLECTIONS, RTDB_PATHS } from "./firebase-init.js";

const VIEW_FEATURE_MAP = {
    "profile-view": "profile",
    "dashboard-view": "dashboard",
    "activity-view": "activity",
    "users-view": "users",
    "permissions-view": "permission",
    "config-view": "config"
};

function showViewDirectly(viewId) {
    document.querySelectorAll(".app-view").forEach((view) => {
        view.style.display = "none";
    });
    const target = document.getElementById(viewId);
    if (target) target.style.display = "block";
}

window.switchView = async function (viewId) {
    const featureKey = VIEW_FEATURE_MAP[viewId];
    const user = auth.currentUser;

    if (featureKey && user) {
        try {
            const userDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.users, user.uid));
            if (userDoc.exists()) {
                const position = (userDoc.data().position || "staff").toLowerCase();
                const permSnap = await get(ref(rtdb, `${RTDB_PATHS.roles}/${position}/${featureKey}`));
                const accessLevel = permSnap.exists() ? Number(permSnap.val()) : 1;

                if (accessLevel !== 1) {
                    const warningModal = document.getElementById("warningModal");
                    if (warningModal) warningModal.style.display = "flex";
                    return;
                }
            }
        } catch (error) {
            console.error("Permission check failed:", error);
        }
    }

    showViewDirectly(viewId);
};

document.getElementById("warningOkBtn")?.addEventListener("click", () => {
    const warningModal = document.getElementById("warningModal");
    if (warningModal) warningModal.style.display = "none";
    showViewDirectly("profile-view");
});