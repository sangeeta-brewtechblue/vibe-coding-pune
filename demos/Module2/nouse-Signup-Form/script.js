const form = document.getElementById("signup-form");
const successBanner = document.getElementById("form-success");

const fullNameInput = document.getElementById("full-name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirm-password");
const termsInput = document.getElementById("terms");
const strengthBar = document.getElementById("strength-bar");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validators = {
  "full-name"(value) {
    const trimmed = value.trim();
    if (!trimmed) return "Full name is required.";
    if (trimmed.length < 2) return "Full name must be at least 2 characters.";
    return "";
  },
  email(value) {
    const trimmed = value.trim();
    if (!trimmed) return "Email address is required.";
    if (!EMAIL_REGEX.test(trimmed)) return "Please enter a valid email address.";
    return "";
  },
  password(value) {
    if (!value) return "Password is required.";
    if (value.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(value)) return "Include at least one uppercase letter.";
    if (!/[a-z]/.test(value)) return "Include at least one lowercase letter.";
    if (!/[0-9]/.test(value)) return "Include at least one number.";
    if (!/[^A-Za-z0-9]/.test(value)) return "Include at least one symbol.";
    return "";
  },
  "confirm-password"(value) {
    if (!value) return "Please confirm your password.";
    if (value !== passwordInput.value) return "Passwords do not match.";
    return "";
  },
  terms() {
    if (!termsInput.checked) return "You must agree to the terms to continue.";
    return "";
  },
};

function setFieldError(input, message) {
  const errorEl = document.getElementById(`${input.id}-error`);
  errorEl.textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

function validateField(input) {
  const validator = validators[input.id];
  if (!validator) return true;
  const message = validator(input.value);
  return setFieldError(input, message);
}

function updatePasswordStrength(value) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  const widths = ["0%", "25%", "50%", "75%", "100%"];
  const colors = ["transparent", "#dc2626", "#d97706", "#2563eb", "#15803d"];

  strengthBar.style.width = widths[score];
  strengthBar.style.backgroundColor = colors[score];
}

// Toggle password visibility
document.querySelectorAll(".toggle-password").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.target);
    const isPassword = target.type === "password";
    target.type = isPassword ? "text" : "password";
    button.textContent = isPassword ? "Hide" : "Show";
    button.setAttribute("aria-pressed", String(isPassword));
  });
});

// Validate on blur and live-revalidate once touched
[fullNameInput, emailInput, passwordInput, confirmPasswordInput].forEach((input) => {
  input.addEventListener("blur", () => {
    input.dataset.touched = "true";
    validateField(input);
  });

  input.addEventListener("input", () => {
    if (input === passwordInput) {
      updatePasswordStrength(input.value);
      if (confirmPasswordInput.dataset.touched === "true") {
        validateField(confirmPasswordInput);
      }
    }
    if (input.dataset.touched === "true") {
      validateField(input);
    }
  });
});

termsInput.addEventListener("change", () => {
  validateField(termsInput);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  successBanner.hidden = true;

  const fields = [fullNameInput, emailInput, passwordInput, confirmPasswordInput, termsInput];
  let firstInvalid = null;

  fields.forEach((field) => {
    field.dataset.touched = "true";
    const isValid = validateField(field);
    if (!isValid && !firstInvalid) {
      firstInvalid = field;
    }
  });

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  successBanner.hidden = false;
  form.reset();
  updatePasswordStrength("");
  fields.forEach((field) => {
    delete field.dataset.touched;
    field.setAttribute("aria-invalid", "false");
  });
});
