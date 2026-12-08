const { Schema, model } = require('mongoose');
const { slots, statuses, visitTypes, roles } = require('./rules');

const user = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  phone: { type: String, required: true, match: /^\d{10}$/ },
  role: { type: String, enum: roles, default: 'patient' }
}, { timestamps: true, collection: 'User' });

const doctor = new Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  consultationFee: { type: Number, required: true, min: 100, max: 5000 },
  isAvailable: { type: Boolean, default: true }
}, { timestamps: true, collection: 'Doctor' });

const appointment = new Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, enum: slots, required: true },
  visitType: { type: String, enum: visitTypes, default: 'in-person' },
  fee: { type: Number, required: true, min: 0 },
  status: { type: String, enum: statuses, default: 'booked' }
}, { timestamps: true, collection: 'Appointment' });

// The database arbitrates simultaneous requests even across API instances.
appointment.index({ doctorId: 1, date: 1, timeSlot: 1 }, {
  unique: true,
  partialFilterExpression: { status: { $in: statuses.filter(status => status !== 'cancelled') } }
});
appointment.index({ patientId: 1, date: -1 });

module.exports = { User: model('User', user), Doctor: model('Doctor', doctor), Appointment: model('Appointment', appointment) };
