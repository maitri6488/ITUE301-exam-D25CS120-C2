require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { User, Doctor, Appointment } = require('./models');
const requestLogger = require('./middleware/requestLogger');
const api = require('./routes');
require('./listeners/reminderListener');

const app = express();
app.use(requestLogger);
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());
app.use('/api/v1', api);
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(field => field.path + ' is invalid or required.');
    return res.status(400).json({ success: false, message: errors.join(' '), errors });
  }
  if (error.name === 'CastError' || error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid identifier or request body.' });
  }
  if (error.code === 11000) {
    const message = error.keyPattern?.email ? 'Email already registered.' : error.keyPattern?.doctorId ? 'This slot is already taken.' : 'A record with this identifier already exists.';
    return res.status(409).json({ success: false, message });
  }
  console.error(error);
  res.status(500).json({ success: false, message: 'An unexpected server error occurred.' });
});

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET before starting MediSlot.');
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log('MediSlot API listening on port ' + port));
}

start().catch(error => {
  console.error(error.message);
  process.exit(1);
});
