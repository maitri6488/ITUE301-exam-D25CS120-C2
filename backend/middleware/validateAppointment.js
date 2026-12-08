const { isValidObjectId } = require('mongoose');
const { slots, visitTypes } = require('../rules');

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body || {};
  const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date) : new Date(NaN);
  // Compare calendar dates in the clinic's timezone. Persist UTC midnight.
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format();
  if (!isValidObjectId(doctorId) || Number.isNaN(+parsed) || parsed.toISOString().slice(0, 10) !== date || date < today || !slots.includes(timeSlot) || !visitTypes.includes(visitType)) {
    return res.status(400).json({ success: false, message: 'Choose a valid doctor, date, time slot and visit type.' });
  }
  req.booking = { doctorId, date: parsed, timeSlot, visitType };
  next();
};
