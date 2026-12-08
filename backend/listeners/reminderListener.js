const appointmentEvents = require('../events/appointmentEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate =
      date instanceof Date ? date.toISOString().slice(0, 10) : String(date);

    console.log(
      `[REMINDER] start ${new Date().toISOString()} | appointmentNo=${appointmentNo} doctor="${doctorName}" date=${formattedDate} slot=${timeSlot}`
    );

    // Simulate 2-second SMS reminder delivery without blocking the HTTP response
    await delay(2000);

    console.log(
      `[REMINDER] done ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
