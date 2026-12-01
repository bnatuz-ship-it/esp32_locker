// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, updateDoc } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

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
const firestore = getFirestore(app);

const userTableBody = document.getElementById("userTableBody");
const searchInput = document.getElementById("searchInput");

// Modal Elements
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
// 1. Load and Render User List Table
// ==========================================
async function loadUserList() {
    if (!userTableBody) return;

    try {
        const querySnapshot = await getDocs(collection(firestore, "users"));
        userTableBody.innerHTML = ""; // Clear loading text

        if (querySnapshot.empty) {
            userTableBody.innerHTML = `<tr><td colspan="4" style="padding: 10px; text-align: center;">No users found.</td></tr>`;
            return;
        }

        querySnapshot.forEach((docSnapshot) => {
            const userData = docSnapshot.data();
            const userId = docSnapshot.id;
            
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

            // Open edit modal on row click
            row.addEventListener("click", () => {
                editUserId.value = userId;
                editDisplayName.value = userData.displayName || "";
                editIdNumber.value = userData.idnumber || userData.idNumber || "";
                editPosition.value = userData.position || "";
                editPhone.value = userData.phone || ""; 
                editPhotoURL.value = userData.photoURL || "";
                editEmail.value = userData.email || "";

                // Set preview image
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

// ==========================================
// 2. Modal Interactions & Live Preview
// ==========================================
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

// Handle Form Submission (Save updates to Firestore)
if (userEditForm) {
    userEditForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const userId = editUserId.value;

        if (!userId) return;

        const updatedData = {
            displayName: editDisplayName.value.trim(),
            idnumber: editIdNumber.value.trim(),
            position: editPosition.value.trim(),
            phone: editPhone.value.trim(),
            photoURL: editPhotoURL.value.trim()
        };

        try {
            const userDocRef = doc(firestore, "users", userId);
            await updateDoc(userDocRef, updatedData);

            alert("User updated successfully!");
            if (userEditModal) userEditModal.style.display = "none";
            
            loadUserList(); // Refresh table
        } catch (error) {
            console.error("Error updating user:", error);
            alert("Failed to update user information.");
        }
    });
}

// ==========================================
// 3. Real-time Search Filter
// ==========================================
if (searchInput) {
    searchInput.addEventListener("input", (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();

        const userRows = document.querySelectorAll("#userTableBody tr");
        userRows.forEach((row) => {
            const rowText = row.textContent.toLowerCase();
            if (rowText.includes(searchTerm) || searchTerm === "") {
                row.style.display = "";
            } else {
                row.style.display = "none";
            }
        });

        const lockerCards = document.querySelectorAll(".relay-card");
        lockerCards.forEach((card) => {
            const cardText = card.textContent.toLowerCase();
            if (cardText.includes(searchTerm) || searchTerm === "") {
                card.style.display = "flex";
            } else {
                card.style.display = "none";
            }
        });
    });
}

// ==========================================
// 4. Lifecycle Hooks (Event-Driven Execution)
// ==========================================
if (auth.currentUser) {
    loadUserList();
}

window.addEventListener("userAuthenticated", () => {
    loadUserList();
});