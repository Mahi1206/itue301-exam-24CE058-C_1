require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');
const Appointment = require('./models/Appointment');

async function seed() {
  await connectDB();

  const doctorsData = [
    {
      name: 'Dr. Aarav Mehta',
      specialization: 'Cardiology',
      consultationFee: 800,
      isAvailable: true,
    },
    {
      name: 'Dr. Priya Nair',
      specialization: 'Dermatology',
      consultationFee: 500,
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Kulkarni',
      specialization: 'Orthopedics',
      consultationFee: 700,
      isAvailable: true,
    },
    {
      name: 'Dr. Sneha Joshi',
      specialization: 'Neurology',
      consultationFee: 1200,
      isAvailable: false,
    },
  ];

  // Clear existing doctors and appointments to keep seed idempotent
  await Appointment.deleteMany({});
  await Doctor.deleteMany({});
  const seededDoctors = await Doctor.insertMany(doctorsData);

  // Upsert demo doctor and patient user accounts for testing
  const doctorPassword = await bcrypt.hash('Doctor@123', 10);
  const patientPassword = await bcrypt.hash('Patient@123', 10);

  await User.findOneAndUpdate(
    { email: 'doctor@medislot.com' },
    {
      name: 'Dr. Aarav Mehta',
      email: 'doctor@medislot.com',
      password: doctorPassword,
      phone: '9876543210',
      role: 'doctor',
    },
    { upsert: true, new: true, runValidators: true }
  );

  const patientUser = await User.findOneAndUpdate(
    { email: 'patient@medislot.com' },
    {
      name: 'Mahi Patel',
      email: 'patient@medislot.com',
      password: patientPassword,
      phone: '9123456789',
      role: 'patient',
    },
    { upsert: true, new: true, runValidators: true }
  );

  const now = new Date();
  const todayUtcMidnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  await Appointment.insertMany([
    {
      appointmentNo: 'MS100001',
      patientId: patientUser._id,
      doctorId: seededDoctors[0]._id,
      date: todayUtcMidnight,
      timeSlot: '09:00',
      visitType: 'in-person',
      fee: seededDoctors[0].consultationFee,
      status: 'booked',
    },
    {
      appointmentNo: 'MS100002',
      patientId: patientUser._id,
      doctorId: seededDoctors[1]._id,
      date: todayUtcMidnight,
      timeSlot: '09:30',
      visitType: 'video',
      fee: Math.round(seededDoctors[1].consultationFee * 0.8),
      status: 'checked-in',
    },
  ]);

  console.log(
    `Seeded ${seededDoctors.length} doctors (including 1 unavailable), 2 demo users, and 2 sample appointments.`
  );
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
