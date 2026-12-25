import { applyTranslations, getCurrentLanguage, setLanguage } from "./i18n.js";

const body = document.body;
const sidebar = body.querySelector("nav");
const sidebarToggle = body.querySelector(".sidebar-toggle");

// Settings Modal & Controls
const openSettingsBtn = document.getElementById("openSettingsBtn");
const settingsModal = document.getElementById("settingsModal");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const languageSelect = document.getElementById("languageSelect");
const darkModeSelect = document.getElementById("darkModeSelect");

const DARK_MODE_STORAGE_KEY = "dashboardDarkMode";

function syncHtmlLang(lang) {
    const normalized = lang === "vi" ? "vi" : "en";
    document.documentElement.lang = normalized;
    body.classList.toggle("lang-vi", normalized === "vi");
}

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

// 1. Restore Dark Mode state on initial page load
const savedDarkMode = (() => {
    try {
        return localStorage.getItem(DARK_MODE_STORAGE_KEY) === "on";
    } catch (_) {
        return body.classList.contains("dark");
    }
})();
applyDarkMode(savedDarkMode);

// 2. Restore Sidebar state on initial page load
if (sidebar && localStorage.getItem("sidebarState") === "closed") {
    sidebar.classList.add("close");
}

// 3. Restore & apply saved Language on initial page load
const initialLanguage = getCurrentLanguage();
syncHtmlLang(initialLanguage);
if (languageSelect) {
    languageSelect.value = initialLanguage;
}
applyTranslations();

// Sidebar Toggle & Persistence
if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", () => {
        sidebar.classList.toggle("close");
        localStorage.setItem("sidebarState", sidebar.classList.contains("close") ? "closed" : "open");
    });
}

// Open Settings Modal
if (openSettingsBtn && settingsModal) {
    openSettingsBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const currentLang = getCurrentLanguage();
        syncHtmlLang(currentLang);
        if (languageSelect) {
            languageSelect.value = currentLang;
        }
        if (darkModeSelect) {
            darkModeSelect.value = body.classList.contains("dark") ? "on" : "off";
        }
        settingsModal.style.display = "flex";
    });
}

// Close Settings Modal via Close Button
if (closeSettingsBtn && settingsModal) {
    closeSettingsBtn.addEventListener("click", () => {
        settingsModal.style.display = "none";
    });
}

// Close Settings Modal when clicking outside the modal box
if (settingsModal) {
    settingsModal.addEventListener("click", (e) => {
        if (e.target === settingsModal) {
            settingsModal.style.display = "none";
        }
    });
}

// Language Selection Change Handler
if (languageSelect) {
    languageSelect.addEventListener("change", (e) => {
        const nextLang = e.target.value;
        setLanguage(nextLang);
        syncHtmlLang(nextLang);
    });
}

// Dark Mode Selection Change Handler
if (darkModeSelect) {
    darkModeSelect.addEventListener("change", (e) => {
        applyDarkMode(e.target.value === "on");
    });
}