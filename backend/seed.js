require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { Doctor, User, Appointment } = require('./models');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Doctor.init(), User.init(), Appointment.init()]);

  await Promise.all([
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({})
  ]);

  const doctors = [
    { name: 'Dr. Anaya Shah', specialization: 'General medicine', consultationFee: 500, isAvailable: true, email: process.env.SEED_DOCTOR_EMAIL ? process.env.SEED_DOCTOR_EMAIL.trim().toLowerCase() : 'anaya@medislot.local' },
    { name: 'Dr. Rohan Mehta', specialization: 'Cardiology', consultationFee: 850, isAvailable: true, email: 'rohan@medislot.local' },
    { name: 'Dr. Kavya Desai', specialization: 'Dermatology', consultationFee: 700, isAvailable: false, email: 'kavya@medislot.local' },
    { name: 'Dr. Meera Patel', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true, email: 'meera@medislot.local' },
    { name: 'Dr. Arjun Rao', specialization: 'Orthopedics', consultationFee: 950, isAvailable: false, email: 'arjun@medislot.local' }
  ];

  const doctorPassword = await bcrypt.hash('Doctor123!', 12);
  const doctorIds = {};
  for (const doctor of doctors) {
    const { email, ...profile } = doctor;
    const savedDoctor = await Doctor.create(profile);
    doctorIds[doctor.name] = savedDoctor._id;
    await User.create({
      name: doctor.name,
      email,
      password: doctorPassword,
      phone: '9000000000',
      role: 'doctor'
    });
  }

  const patientPassword = await bcrypt.hash('Patient123!', 12);
  const patients = [
    { name: 'Aarav Kumar', email: 'aarav@example.com', phone: '9876500001' },
    { name: 'Diya Sharma', email: 'diya@example.com', phone: '9876500002' },
    { name: 'Kabir Singh', email: 'kabir@example.com', phone: '9876500003' },
    { name: 'Myra Nair', email: 'myra@example.com', phone: '9876500004' }
  ];
  const patientIds = {};
  for (const patient of patients) {
    const savedPatient = await User.create({ ...patient, role: 'patient', password: patientPassword });
    patientIds[patient.name] = savedPatient._id;
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const dateAfter = days => new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
  const appointmentData = [
    { appointmentNo: 'MS-DEMO-0001', patientId: patientIds['Aarav Kumar'], doctorId: doctorIds['Dr. Anaya Shah'], date: dateAfter(1), timeSlot: '09:00', visitType: 'in-person', fee: 500, status: 'booked' },
    { appointmentNo: 'MS-DEMO-0002', patientId: patientIds['Diya Sharma'], doctorId: doctorIds['Dr. Rohan Mehta'], date: dateAfter(2), timeSlot: '09:30', visitType: 'video', fee: 680, status: 'checked-in' },
    { appointmentNo: 'MS-DEMO-0003', patientId: patientIds['Kabir Singh'], doctorId: doctorIds['Dr. Meera Patel'], date: dateAfter(3), timeSlot: '10:00', visitType: 'in-person', fee: 600, status: 'in-consultation' },
    { appointmentNo: 'MS-DEMO-0004', patientId: patientIds['Myra Nair'], doctorId: doctorIds['Dr. Anaya Shah'], date: dateAfter(4), timeSlot: '10:30', visitType: 'video', fee: 400, status: 'completed' },
    { appointmentNo: 'MS-DEMO-0005', patientId: patientIds['Aarav Kumar'], doctorId: doctorIds['Dr. Rohan Mehta'], date: dateAfter(5), timeSlot: '11:00', visitType: 'in-person', fee: 850, status: 'cancelled' },
    { appointmentNo: 'MS-DEMO-0006', patientId: patientIds['Diya Sharma'], doctorId: doctorIds['Dr. Meera Patel'], date: dateAfter(6), timeSlot: '11:30', visitType: 'video', fee: 480, status: 'booked' },
    { appointmentNo: 'MS-DEMO-0007', patientId: patientIds['Kabir Singh'], doctorId: doctorIds['Dr. Kavya Desai'], date: dateAfter(7), timeSlot: '12:00', visitType: 'in-person', fee: 700, status: 'cancelled' },
    { appointmentNo: 'MS-DEMO-0008', patientId: patientIds['Myra Nair'], doctorId: doctorIds['Dr. Arjun Rao'], date: dateAfter(8), timeSlot: '12:30', visitType: 'in-person', fee: 950, status: 'cancelled' }
  ];
  await Appointment.insertMany(appointmentData);

  console.log('MediSlot dataset reset complete.');
  console.log('Doctors: 5 (3 available, 2 unavailable)');
  console.log('Users: 5 doctors, 4 patients');
  console.log('Appointments: 8');
  console.log('Doctor password: Doctor123!');
  console.log('Patient password: Patient123!');
}
seed().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
