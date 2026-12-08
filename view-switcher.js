import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

const viewFeatureMap = {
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
    if (target) {
        target.style.display = "block";
    }
}

window.switchView = async function (viewId) {
    const featureKey = viewFeatureMap[viewId];

    if (featureKey) {
        const auth = getAuth();
        const user = auth.currentUser;

        if (user) {
            try {
                const db = getFirestore();
                const rtdb = getDatabase();

                const userDoc = await getDoc(doc(db, "users", user.uid));
                if (userDoc.exists()) {
                    const position = (userDoc.data().position || "staff").toLowerCase();

                    const permSnap = await get(ref(rtdb, `roles/${position}/${featureKey}`));
                    const accessLevel = permSnap.exists() ? Number(permSnap.val()) : 1;

                    if (accessLevel !== 1) {
                        const warningModal = document.getElementById("warningModal");
                        if (warningModal) {
                            warningModal.style.display = "flex";
                        }
                        return; // Block view switching
                    }
                }
            } catch (error) {
                console.error("Permission check failed:", error);
            }
        }
    }

    showViewDirectly(viewId);
};

const warningOkBtn = document.getElementById("warningOkBtn");
if (warningOkBtn) {
    warningOkBtn.addEventListener("click", () => {
        const warningModal = document.getElementById("warningModal");
        if (warningModal) {
            warningModal.style.display = "none";
        }
        showViewDirectly("profile-view");
    });
}