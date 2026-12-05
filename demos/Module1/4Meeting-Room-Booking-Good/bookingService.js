(function (global) {
  const MIN_DURATION_MINUTES = 15;
  const MAX_DURATION_MINUTES = 120;

  function parseLocalDateTime(dateStr, timeStr) {
    if (!dateStr || !timeStr) return null;
    const [year, month, day] = dateStr.split("-").map(Number);
    const [hours, minutes] = timeStr.split(":").map(Number);
    if (
      Number.isNaN(year) ||
      Number.isNaN(month) ||
      Number.isNaN(day) ||
      Number.isNaN(hours) ||
      Number.isNaN(minutes)
    ) {
      return null;
    }
    return new Date(year, month - 1, day, hours, minutes, 0, 0);
  }

  function toMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function hasSlotConflict(bookings, { room, date, startTime, endTime }) {
    if (!room || !date || !startTime || !endTime) return false;
    const newStart = toMinutes(startTime);
    const newEnd = toMinutes(endTime);

    return bookings.some((booking) => {
      if (booking.room !== room || booking.date !== date) return false;
      const existingStart = toMinutes(booking.startTime);
      const existingEnd = toMinutes(booking.endTime);
      return newStart < existingEnd && newEnd > existingStart;
    });
  }

  function validateBooking(input, bookings, now = new Date()) {
    const errors = {
      title: "",
      room: "",
      date: "",
      startTime: "",
      endTime: "",
      conflict: "",
    };

    const title = (input.title || "").trim();
    if (!title) {
      errors.title = "Meeting title is required.";
    }

    if (!input.room) {
      errors.room = "Please select a meeting room.";
    }

    if (!input.date) {
      errors.date = "Please select a date.";
    } else {
      const selectedDate = parseLocalDateTime(input.date, "00:00");
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      if (selectedDate && selectedDate.getTime() < todayStart.getTime()) {
        errors.date = "Date cannot be in the past.";
      }
    }

    if (!input.startTime) {
      errors.startTime = "Start time is required.";
    }

    if (!input.endTime) {
      errors.endTime = "End time is required.";
    }

    const startDateTime = parseLocalDateTime(input.date, input.startTime);
    const endDateTime = parseLocalDateTime(input.date, input.endTime);

    if (startDateTime && startDateTime.getTime() < now.getTime()) {
      errors.startTime = "Start time cannot be in the past.";
    }

    let durationMinutes = null;
    if (startDateTime && endDateTime) {
      durationMinutes = Math.round((endDateTime.getTime() - startDateTime.getTime()) / 60000);
      if (durationMinutes <= 0) {
        errors.endTime = "End time must be after start time.";
      } else if (durationMinutes < MIN_DURATION_MINUTES) {
        errors.endTime = `Minimum duration is ${MIN_DURATION_MINUTES} minutes.`;
      } else if (durationMinutes > MAX_DURATION_MINUTES) {
        errors.endTime = `Maximum duration is ${MAX_DURATION_MINUTES / 60} hours (${MAX_DURATION_MINUTES} minutes).`;
      }
    }

    if (
      !errors.room &&
      !errors.date &&
      !errors.startTime &&
      !errors.endTime &&
      hasSlotConflict(bookings, input)
    ) {
      errors.conflict = "This room is already booked during the selected time slot.";
    }

    const isValid = Object.values(errors).every((msg) => msg === "");

    return {
      isValid,
      errors,
      durationMinutes,
    };
  }

  global.bookingService = {
    MIN_DURATION_MINUTES,
    MAX_DURATION_MINUTES,
    validateBooking,
    hasSlotConflict,
  };
})(window);
