const form = document.getElementById("booking-form");
const alertBox = document.getElementById("booking-alert");
const titleInput = document.getElementById("meeting-title");
const roomSelect = document.getElementById("room-select");
const dateInput = document.getElementById("booking-date");
const startTimeInput = document.getElementById("start-time");
const endTimeInput = document.getElementById("end-time");
const durationPreview = document.getElementById("duration-preview");
const bookingsList = document.getElementById("bookings-list");

const todayISO = new Date().toISOString().split("T")[0];
dateInput.value = todayISO;

const bookings = [
  {
    title: "Design Review",
    room: "Conference Room A (12 seats)",
    date: todayISO,
    startTime: "09:00",
    endTime: "10:00",
  },
];

function toMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function updateDurationPreview() {
  if (!startTimeInput.value || !endTimeInput.value) {
    durationPreview.textContent = "Duration: --";
    return;
  }
  const diff = toMinutes(endTimeInput.value) - toMinutes(startTimeInput.value);
  if (diff <= 0) {
    durationPreview.textContent = "Duration: End time must be after start time";
    return;
  }
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  durationPreview.textContent = `Duration: ${hours}h ${mins}m`;
}

function setFieldError(input, message) {
  const errorEl = document.getElementById(`${input.id}-error`);
  errorEl.textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

function showAlert(message, type) {
  alertBox.textContent = message;
  alertBox.className = `alert alert--${type}`;
  alertBox.hidden = false;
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

function hasConflict(room, date, startTime, endTime) {
  const newStart = toMinutes(startTime);
  const newEnd = toMinutes(endTime);
  return bookings.some((b) => {
    if (b.room !== room || b.date !== date) return false;
    const existingStart = toMinutes(b.startTime);
    const existingEnd = toMinutes(b.endTime);
    return newStart < existingEnd && newEnd > existingStart;
  });
}

startTimeInput.addEventListener("input", updateDurationPreview);
endTimeInput.addEventListener("input", updateDurationPreview);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  alertBox.hidden = true;

  const isTitleValid = setFieldError(
    titleInput,
    titleInput.value.trim() ? "" : "Meeting title is required."
  );
  const isRoomValid = setFieldError(
    roomSelect,
    roomSelect.value ? "" : "Please select a meeting room."
  );
  const isDateValid = setFieldError(
    dateInput,
    dateInput.value ? "" : "Please select a date."
  );
  const isStartValid = setFieldError(
    startTimeInput,
    startTimeInput.value ? "" : "Start time is required."
  );

  let endError = "";
  if (!endTimeInput.value) {
    endError = "End time is required.";
  } else if (
    startTimeInput.value &&
    toMinutes(endTimeInput.value) <= toMinutes(startTimeInput.value)
  ) {
    endError = "End time must be after start time.";
  }
  const isEndValid = setFieldError(endTimeInput, endError);

  if (!isTitleValid || !isRoomValid || !isDateValid || !isStartValid || !isEndValid) {
    return;
  }

  if (hasConflict(roomSelect.value, dateInput.value, startTimeInput.value, endTimeInput.value)) {
    showAlert("This room is already booked during the selected time slot.", "error");
    return;
  }

  bookings.push({
    title: titleInput.value.trim(),
    room: roomSelect.value,
    date: dateInput.value,
    startTime: startTimeInput.value,
    endTime: endTimeInput.value,
  });

  renderBookings();
  showAlert(`Booked ${roomSelect.value} for ${startTimeInput.value} - ${endTimeInput.value}.`, "success");
  titleInput.value = "";
});

updateDurationPreview();
renderBookings();
