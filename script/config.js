// Import Firebase modules using version 13.2.0 uniformly
import { ref, set, onValue } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-database.js";
import { auth, rtdb as db, RTDB_PATHS } from "./firebase-init.js";
import { t, applyTranslations } from "./i18n.js";

const configContainer = document.getElementById("configContainer");
const LOCKER_COUNT = 66;
const DEFAULT_LOCKER_LIMIT = 10;
const EMPTY_LOCKER_IMAGE = "img/empty.webp";

function formatCardTitle(index) {
    return t("lockerConfigCardTitle", `Locker ${index} Config`).replace("{index}", index);
}

// ==========================================
// 1. Load and Render Configuration Panel
// ==========================================
function loadConfigPanel() {
    if (!configContainer) return;
    configContainer.innerHTML = "";

    for (let i = 1; i <= LOCKER_COUNT; i++) {
        const relayKey = `relay${i}`;
        const relayRef = ref(db, `${RTDB_PATHS.relays || "relays"}/${relayKey}`);

        const card = document.createElement("div");
        card.className = "config-card";

        card.innerHTML = `
            <h3 data-i18n="lockerConfigCardTitle">${formatCardTitle(i)}</h3>
            <div class="config-img-container">
                <img id="config-img-preview-${i}" src="${EMPTY_LOCKER_IMAGE}" alt="Preview" class="config-img-preview">
            </div>

            <div class="config-form-group">
                <label for="config-name-${i}" data-i18n="configNameLabel">${t("configNameLabel", "Name:")}</label>
                <input type="text" id="config-name-${i}">
            </div>

            <div class="config-form-group">
                <label for="config-info-${i}" data-i18n="configInfoLabel">${t("configInfoLabel", "Tool Info / Specs:")}</label>
                <textarea id="config-info-${i}" rows="3" data-i18n-placeholder="configInfoPlaceholder" placeholder="${t("configInfoPlaceholder", "Enter tool specifications (press Enter for new lines)...")}" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 6px; background: var(--panel-color); color: var(--text-color); font-size: 0.9rem; font-family: inherit; resize: vertical; outline: none;"></textarea>
            </div>

            <div class="config-form-group">
                <label for="config-whitelist-${i}" data-i18n="configWhitelistLabel">${t("configWhitelistLabel", "Whitelist (Emails):")}</label>
                <textarea id="config-whitelist-${i}" rows="2" data-i18n-placeholder="configWhitelistPlaceholder" placeholder="${t("configWhitelistPlaceholder", "Leave empty for all users, or enter emails (one per line / comma-separated)...")}" style="padding: 8px; border: 1px solid var(--border-color); border-radius: 6px; background: var(--panel-color); color: var(--text-color); font-size: 0.9rem; font-family: inherit; resize: vertical; outline: none;"></textarea>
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
                    <input type="number" id="config-limit-${i}" min="1" value="${DEFAULT_LOCKER_LIMIT}">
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
        const infoInput = document.getElementById(`config-info-${i}`);
        const whitelistInput = document.getElementById(`config-whitelist-${i}`);
        const imageInput = document.getElementById(`config-image-${i}`);
        const qtyInput = document.getElementById(`config-qty-${i}`);
        const limitInput = document.getElementById(`config-limit-${i}`);
        const stateInput = document.getElementById(`config-state-${i}`);
        const sensorInput = document.getElementById(`config-sensor-${i}`);
        const statusModeSelect = document.getElementById(`config-status-mode-${i}`);
        const statusInput = document.getElementById(`config-status-${i}`);
        const imgPreview = document.getElementById(`config-img-preview-${i}`);
        const saveBtn = document.getElementById(`config-save-${i}`);

        // Listen for live database values
        onValue(relayRef, (snapshot) => {
            if (snapshot.exists()) {
                const val = snapshot.val();
                const name = val.name || `Locker ${i}`;
                const info = typeof val.info === "string" ? val.info.replace(/\\n/g, "\n") : "";
                const whitelist = typeof val.whitelist === "string" ? val.whitelist.replace(/\\n/g, "\n") : "";
                const imageUrl = val.imageUrl || "";
                const quantity = val.quantity !== undefined ? val.quantity : 0;
                const limit = val.limit !== undefined ? val.limit : DEFAULT_LOCKER_LIMIT;
                const state = val.state !== undefined ? val.state : 0;
                const sensor = val.sensor !== undefined ? (Number(val.sensor) === 1 ? 1 : 0) : 0;
                const isInactive = typeof val.status === "string" && val.status.trim().toUpperCase() === "INACTIVE";
                const status = isInactive ? "INACTIVE" : (quantity > 0 ? "READY" : "EMPTY");

                if (document.activeElement !== nameInput) nameInput.value = name;
                if (document.activeElement !== infoInput) infoInput.value = info;
                if (document.activeElement !== whitelistInput) whitelistInput.value = whitelist;
                if (document.activeElement !== imageInput) {
                    imageInput.value = imageUrl;
                    imgPreview.src = imageUrl ? imageUrl : EMPTY_LOCKER_IMAGE;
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
                    info: "",
                    whitelist: "",
                    imageUrl: "",
                    quantity: 0,
                    limit: DEFAULT_LOCKER_LIMIT,
                    state: 0,
                    sensor: 0,
                    status: "INACTIVE"
                }).catch((err) => {
                    console.error(`Failed to initialize relays/${relayKey}:`, err);
                });
            }
        });

        // Instant thumbnail preview while typing image URL
        imageInput.addEventListener("input", (e) => {
            const url = e.target.value.trim();
            imgPreview.src = url !== "" ? url : EMPTY_LOCKER_IMAGE;
        });

        // Preview status & enforce max attribute when Limit or Quantity changes
        function updateStatusPreview() {
            const parsedLimit = Math.max(1, parseInt(limitInput.value, 10) || 1);
            qtyInput.max = parsedLimit;

            let qty = parseInt(qtyInput.value, 10) || 0;
            if (qty > parsedLimit) {
                qty = parsedLimit;
                qtyInput.value = qty;
            }

            statusInput.value = statusModeSelect.value === "INACTIVE"
                ? "INACTIVE"
                : (qty > 0 ? "READY" : "EMPTY");
        }

        limitInput.addEventListener("input", updateStatusPreview);
        statusModeSelect.addEventListener("change", updateStatusPreview);
        qtyInput.addEventListener("input", updateStatusPreview);

        // Save button action
        saveBtn.addEventListener("click", async () => {
            const newName = nameInput.value.trim() || `Locker ${i}`;
            const newInfo = infoInput.value.trim();
            const newWhitelist = whitelistInput.value.trim();
            const newImage = imageInput.value.trim();
            const newLimit = Math.max(1, parseInt(limitInput.value, 10) || 1);
            let newQty = Math.max(0, parseInt(qtyInput.value, 10) || 0);
            if (newQty > newLimit) newQty = newLimit;

            const newState = parseInt(stateInput.value, 10) === 1 ? 1 : 0;
            const newSensor = parseInt(sensorInput.value, 10) === 1 ? 1 : 0;
            const calculatedStatus = statusModeSelect.value === "INACTIVE"
                ? "INACTIVE"
                : (newQty > 0 ? "READY" : "EMPTY");

            const payload = {
                name: newName,
                info: newInfo,
                whitelist: newWhitelist,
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
// 2. Lifecycle & Language Change Hooks
// ==========================================
window.addEventListener("languageChanged", () => {
    if (typeof applyTranslations === "function") {
        applyTranslations();
    }
    configContainer?.querySelectorAll(".config-card").forEach((card) => {
        const idx = card.dataset.lockerIndex;
        const h3 = card.querySelector("h3");
        if (idx && h3) {
            h3.textContent = formatCardTitle(idx);
        }
    });
});

if (auth.currentUser) {
    loadConfigPanel();
}

window.addEventListener("userAuthenticated", () => {
    loadConfigPanel();
});