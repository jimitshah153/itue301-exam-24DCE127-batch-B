const appointmentEvents = require('../events/appointmentEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const startTime = new Date().toISOString();
    const formattedDate =
      payload.date instanceof Date
        ? payload.date.toISOString().split('T')[0]
        : String(payload.date);

    console.log(
      `[REMINDER] start | ${startTime} | Sending SMS reminder for ${payload.appointmentNo} (${payload.doctorName}, ${formattedDate} at ${payload.timeSlot})`
    );

    // Simulate a 2-second external SMS gateway call
    await delay(2000);

    const doneTime = new Date().toISOString();
    console.log(
      `[REMINDER] done  | ${doneTime} | SMS reminder sent for ${payload.appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error | Failed to send reminder:', err.message);
  }
});
