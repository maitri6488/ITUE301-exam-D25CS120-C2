const { setTimeout: delay } = require('node:timers/promises');
const events = require('../events/appointmentEvents');

events.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log('[REMINDER] start ' + new Date().toISOString() + ' ' + appointmentNo);
    await delay(2000);
    console.log('[REMINDER] done ' + new Date().toISOString() + ' ' + appointmentNo + ' | ' + doctorName + ' | ' + date.toISOString().slice(0, 10) + ' ' + timeSlot);
  } catch (error) {
    console.error('[REMINDER] failed', appointmentNo, error.message);
  }
});
