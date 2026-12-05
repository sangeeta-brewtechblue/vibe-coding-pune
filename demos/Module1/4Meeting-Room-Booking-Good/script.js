const form = document.getElementById("booking-form");
const alertBox = document.getElementById("booking-alert");
const titleInput = document.getElementById("meeting-title");
const roomSelect = document.getElementById("room-select");
const dateInput = document.getElementById("booking-date");
const startTimeInput = document.getElementById("start-time");
const endTimeInput = document.getElementById("end-time");
const durationPreview = document.getElementById("duration-preview");
const submitBtn = document.getElementById("submit-btn");
const bookingsList = document.getElementById("bookings-list");

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLocalTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

const now = new Date();
const defaultStart = new Date(now.getTime() + 30 * 60000);
const defaultEnd = new Date(defaultStart.getTime() + 60 * 60000);

dateInput.value = formatLocalDate(defaultStart);
dateInput.min = formatLocalDate(now);
startTimeInput.value = formatLocalTime(defaultStart);
endTimeInput.value = formatLocalTime(defaultEnd);

const bookings = [
  {
    title: "Design Review",
    room: "Conference Room A (12 seats)",
    date: formatLocalDate(now),
    startTime: "09:00",
    endTime: "10:00",
  },
];

function setFieldError(input, message) {
  const errorEl = document.getElementById(`${input.id}-error`);
  errorEl.textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

function showAlert(message, type) {
  alertBox.textContent = message;
  alertBox.className = `alert alert--${type}`;
  alertBox.hidden = false;
}

function hideAlert() {
  alertBox.hidden = true;
}

function renderBookings() {
  bookingsList.innerHTML = "";
  bookings.forEach((booking) => {
    const li = document.createElement("li");
    li.className = "booking-item";
    li.innerHTML = `
      <div class="booking-item__title">${booking.title}</div>
      <div class="booking-item__meta">${booking.room}</div>
      <div class="booking-item__meta">${booking.date} &middot; ${booking.startTime} - ${booking.endTime}</div>
    `;
    bookingsList.appendChild(li);
  });
}

function getFormValues() {
  return {
    title: titleInput.value,
    room: roomSelect.value,
    date: dateInput.value,
    startTime: startTimeInput.value,
    endTime: endTimeInput.value,
  };
}

function validateAndSyncUI() {
  const result = window.bookingService.validateBooking(getFormValues(), bookings, new Date());

  setFieldError(titleInput, result.errors.title);
  setFieldError(roomSelect, result.errors.room);
  setFieldError(dateInput, result.errors.date);
  setFieldError(startTimeInput, result.errors.startTime);
  setFieldError(endTimeInput, result.errors.endTime);

  if (result.durationMinutes !== null && result.durationMinutes > 0) {
    const hours = Math.floor(result.durationMinutes / 60);
    const mins = result.durationMinutes % 60;
    durationPreview.textContent = `Duration: ${hours}h ${mins}m`;
  } else {
    durationPreview.textContent = "Duration: --";
  }

  if (result.errors.conflict) {
    showAlert(result.errors.conflict, "error");
  } else if (alertBox.classList.contains("alert--error")) {
    hideAlert();
  }

  submitBtn.disabled = !result.isValid;
  return result;
}

[titleInput, roomSelect, dateInput, startTimeInput, endTimeInput].forEach((el) => {
  el.addEventListener("input", validateAndSyncUI);
  el.addEventListener("change", validateAndSyncUI);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = validateAndSyncUI();
  if (!result.isValid) return;

  const values = getFormValues();
  bookings.push({
    title: values.title.trim(),
    room: values.room,
    date: values.date,
    startTime: values.startTime,
    endTime: values.endTime,
  });

  renderBookings();
  showAlert(`Booked ${values.room} for ${values.startTime} - ${values.endTime}.`, "success");
  titleInput.value = "";
  validateAndSyncUI();
});

renderBookings();
validateAndSyncUI();
