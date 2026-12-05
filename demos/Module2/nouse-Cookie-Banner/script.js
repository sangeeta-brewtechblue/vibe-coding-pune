const STORAGE_KEY = "cookie_consent_preferences_v1";

const popup = document.getElementById("cookie-popup");
const preferencesSection = document.getElementById("cookie-preferences");
const analyticsToggle = document.getElementById("toggle-analytics");
const marketingToggle = document.getElementById("toggle-marketing");

const acceptAllBtn = document.getElementById("accept-all-btn");
const rejectBtn = document.getElementById("reject-btn");
const customizeBtn = document.getElementById("customize-btn");
const savePrefsBtn = document.getElementById("save-prefs-btn");

const openPreferencesBtn = document.getElementById("open-preferences-btn");
const resetConsentBtn = document.getElementById("reset-consent-btn");
const consentSummary = document.getElementById("consent-summary");

function readStoredConsent() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveConsent(consent) {
  const payload = {
    essential: true,
    analytics: Boolean(consent.analytics),
    marketing: Boolean(consent.marketing),
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors in restricted environments
  }

  renderConsentSummary(payload);
  hidePopup();
}

function renderConsentSummary(consent) {
  if (!consent) {
    consentSummary.textContent = "No preference saved yet.";
    return;
  }

  const enabled = ["Essential"];
  if (consent.analytics) enabled.push("Analytics");
  if (consent.marketing) enabled.push("Marketing");

  consentSummary.textContent = `Active cookies: ${enabled.join(", ")}.`;
}

function setCustomizeMode(expanded) {
  preferencesSection.hidden = !expanded;
  savePrefsBtn.hidden = !expanded;
  customizeBtn.hidden = expanded;
  customizeBtn.setAttribute("aria-expanded", String(expanded));
}

function showPopup(expandPreferences = false) {
  const existing = readStoredConsent();
  analyticsToggle.checked = Boolean(existing?.analytics);
  marketingToggle.checked = Boolean(existing?.marketing);

  setCustomizeMode(expandPreferences);
  popup.hidden = false;
  requestAnimationFrame(() => {
    popup.classList.add("is-visible");
    acceptAllBtn.focus();
  });
}

function hidePopup() {
  popup.classList.remove("is-visible");
  setTimeout(() => {
    if (!popup.classList.contains("is-visible")) {
      popup.hidden = true;
    }
  }, 220);
}

acceptAllBtn.addEventListener("click", () => {
  saveConsent({ analytics: true, marketing: true });
});

rejectBtn.addEventListener("click", () => {
  saveConsent({ analytics: false, marketing: false });
});

customizeBtn.addEventListener("click", () => {
  setCustomizeMode(true);
  analyticsToggle.focus();
});

savePrefsBtn.addEventListener("click", () => {
  saveConsent({
    analytics: analyticsToggle.checked,
    marketing: marketingToggle.checked,
  });
});

openPreferencesBtn.addEventListener("click", () => {
  showPopup(true);
});

resetConsentBtn.addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  renderConsentSummary(null);
  showPopup(false);
});

// Initialize on load
const initialConsent = readStoredConsent();
renderConsentSummary(initialConsent);
if (!initialConsent) {
  showPopup(false);
}
