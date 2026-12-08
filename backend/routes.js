const { randomUUID } = require('node:crypto');
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const NodeCache = require('node-cache');
const { User, Doctor, Appointment } = require('./models');
const { progression } = require('./rules');
const authGuard = require('./middleware/authGuard');
const authorize = require('./middleware/authorize');
const validateAppointment = require('./middleware/validateAppointment');
const events = require('./events/appointmentEvents');

const api = express.Router();
const cache = new NodeCache({ stdTTL: 60 });
const doctorKey = 'doctors:all';
let doctorCacheVersion = 0;
const fail = (res, code, message) => res.status(code).json({ success: false, message });
const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

api.post('/auth/register', async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return fail(res, 400, 'Use a password of at least 8 characters and at most 72 bytes.');
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), phone, role: 'patient' });
  res.status(201).json({ success: true, user: publicUser(user) });
});

api.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password) > 72) return fail(res, 400, 'Enter a valid email and password.');
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) return fail(res, 401, 'Incorrect email or password.');
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, user: publicUser(user) });
});

api.get('/doctors', async (_req, res) => {
  const hit = cache.get(doctorKey);
  if (hit) return res.set('X-Cache', 'HIT').json({ success: true, doctors: hit });
  const version = doctorCacheVersion;
  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  if (version === doctorCacheVersion) cache.set(doctorKey, doctors);
  res.set('X-Cache', 'MISS').json({ success: true, doctors });
});

api.patch('/doctors/:id', authGuard, authorize('doctor'), async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, [{ $set: { isAvailable: { $not: ['$isAvailable'] } } }], { new: true });
  if (!doctor) return fail(res, 404, 'Doctor not found.');
  doctorCacheVersion += 1;
  cache.del(doctorKey);
  res.json({ success: true, doctor });
});

api.post('/appointments', authGuard, authorize('patient'), validateAppointment, async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.booking;
  const doctor = await Doctor.findById(doctorId);
  if (!doctor?.isAvailable) return fail(res, 400, 'This doctor is currently unavailable.');
  if (await Appointment.exists({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })) {
    return fail(res, 409, 'This slot is already taken.');
  }
  const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;
  const appointment = await Appointment.create({ ...req.booking, patientId: req.user.id, fee, appointmentNo: 'MS-' + randomUUID().toUpperCase() });
  events.emit('appointment-booked', { appointmentNo: appointment.appointmentNo, doctorName: doctor.name, date, timeSlot });
  res.status(201).json({ success: true, appointmentNo: appointment.appointmentNo, appointment });
});

api.get('/appointments/my', authGuard, authorize('patient'), async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id }).sort({ date: -1, timeSlot: -1 }).populate('doctorId', 'name specialization');
  res.json({ success: true, appointments });
});

api.get('/appointments/doctor', authGuard, authorize('doctor'), async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return fail(res, 404, 'Doctor account not found.');
  const doctor = await Doctor.findOne({ name: user.name });
  if (!doctor) return fail(res, 404, 'Doctor profile not found.');
  const appointments = await Appointment.find({ doctorId: doctor._id })
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name email phone')
    .populate('doctorId', 'name specialization');
  res.json({ success: true, doctor, appointments });
});

api.patch('/appointments/:id/cancel', authGuard, async (req, res) => {
  const current = await Appointment.findById(req.params.id);
  if (!current) return fail(res, 404, 'Appointment not found.');
  if (!current.patientId.equals(req.user.id)) return fail(res, 403, 'Only the patient who booked this appointment can cancel it.');
  const appointment = await Appointment.findOneAndUpdate(
    { _id: current.id, status: 'booked' }, { status: 'cancelled' }, { new: true }
  ).populate('doctorId', 'name specialization');
  if (!appointment) return fail(res, 400, 'Only booked appointments can be cancelled.');
  res.json({ success: true, appointment });
});

api.patch('/appointments/:id/status', authGuard, authorize('doctor'), async (req, res) => {
  const { status } = req.body || {};
  const nextStep = progression.indexOf(status);
  const current = await Appointment.findById(req.params.id);
  if (!current) return fail(res, 404, 'Appointment not found.');

  const user = await User.findById(req.user.id);
  const doctor = user ? await Doctor.findOne({ name: user.name }) : null;
  if (!doctor || !current.doctorId.equals(doctor._id)) {
    return fail(res, 403, 'This appointment does not belong to your doctor profile.');
  }

  if (nextStep < 1 || current.status !== progression[nextStep - 1]) return fail(res, 400, 'Select the next status in the visit sequence.');
  const appointment = await Appointment.findOneAndUpdate({ _id: current.id, status: current.status }, { status }, { new: true })
    .populate('patientId', 'name email phone');
  if (!appointment) return fail(res, 400, 'The appointment status has changed.');
  res.json({ success: true, appointment });
});

module.exports = api;
