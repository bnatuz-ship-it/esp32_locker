import { collection, getDocs, doc, updateDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { auth, db as firestore, DEFAULT_AVATAR_SRC, FIRESTORE_COLLECTIONS } from "./firebase-init.js";

// ==========================================
// DOM References
// ==========================================
const userTableBody = document.getElementById("userTableBody");
const searchInput = document.getElementById("searchInput");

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

// ==========================================
// Load & Render User Table
// ==========================================
async function loadUserList() {
    if (!userTableBody) return;

    try {
        const querySnapshot = await getDocs(collection(firestore, FIRESTORE_COLLECTIONS.users));
        userTableBody.innerHTML = "";

        if (querySnapshot.empty) {
            userTableBody.innerHTML = `<tr><td colspan="4" style="padding: 10px; text-align: center;">No users found.</td></tr>`;
            return;
        }

        querySnapshot.forEach((docSnapshot) => {
            const userData = docSnapshot.data();
            const displayName = userData.displayName || "N/A";
            const email = userData.email || "N/A";
            const idNumber = userData.idnumber || userData.idNumber || "N/A";
            const position = userData.position || "N/A";

            const row = document.createElement("tr");
            row.style.borderBottom = "1px solid var(--border-color)";
            row.style.cursor = "pointer";
            row.innerHTML = `
                <td style="padding: 10px;">${displayName}</td>
                <td style="padding: 10px;">${idNumber}</td>
                <td style="padding: 10px;">${position}</td>
                <td style="padding: 10px;">${email}</td>
            `;

            row.addEventListener("click", () => {
                editUserId.value = docSnapshot.id;
                editDisplayName.value = userData.displayName || "";
                editIdNumber.value = userData.idnumber || userData.idNumber || "";
                editPosition.value = userData.position || "";
                editPhone.value = userData.phone || "";
                editPhotoURL.value = userData.photoURL || "";
                editEmail.value = userData.email || "";

                if (editAvatarPreview) {
                    const photo = userData.photoURL;
                    editAvatarPreview.src = photo && photo.trim() !== "" ? photo : DEFAULT_AVATAR_SRC;
                }
                if (userEditModal) userEditModal.style.display = "flex";
            });

            userTableBody.appendChild(row);
        });
    } catch (error) {
        console.error("Error fetching user list:", error);
        userTableBody.innerHTML = `<tr><td colspan="4" style="padding: 10px; text-align: center; color: #e74c3c;">Failed to load users.</td></tr>`;
    }
}

// ==========================================
// Modal, Search & Lifecycle Hooks
// ==========================================
editPhotoURL?.addEventListener("input", (e) => {
    if (!editAvatarPreview) return;
    const val = e.target.value.trim();
    editAvatarPreview.src = val !== "" ? val : DEFAULT_AVATAR_SRC;
});

closeUserModalBtn?.addEventListener("click", () => {
    if (userEditModal) userEditModal.style.display = "none";
});

userEditForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const userId = editUserId.value;
    if (!userId) return;

    try {
        await updateDoc(doc(firestore, FIRESTORE_COLLECTIONS.users, userId), {
            displayName: editDisplayName.value.trim(),
            idnumber: editIdNumber.value.trim(),
            position: editPosition.value.trim(),
            phone: editPhone.value.trim(),
            photoURL: editPhotoURL.value.trim()
        });
        alert("User updated successfully!");
        if (userEditModal) userEditModal.style.display = "none";
        loadUserList();
    } catch (error) {
        console.error("Error updating user:", error);
        alert("Failed to update user information.");
    }
});

searchInput?.addEventListener("input", (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();

    document.querySelectorAll("#userTableBody tr").forEach((row) => {
        row.style.display = !searchTerm || row.textContent.toLowerCase().includes(searchTerm) ? "" : "none";
    });

    document.querySelectorAll(".relay-card").forEach((card) => {
        card.style.display = !searchTerm || card.textContent.toLowerCase().includes(searchTerm) ? "flex" : "none";
    });
});

if (auth.currentUser) loadUserList();
window.addEventListener("userAuthenticated", loadUserList);