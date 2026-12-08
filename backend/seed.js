require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Patel',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Shah',
    specialization: 'Dermatology',
    consultationFee: 400,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'Orthopedics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Joshi',
    specialization: 'Pediatrics',
    consultationFee: 350,
    isAvailable: false,
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is required in .env to run seed.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  await Doctor.deleteMany({});
  const insertedDoctors = await Doctor.insertMany(SEED_DOCTORS);
  console.log(`Seeded ${insertedDoctors.length} doctors (1 unavailable).`);

  // Ensure a sample doctor login account exists (role: 'doctor')
  const doctorEmail = 'doctor@medislot.com';
  const existingDoctorUser = await User.findOne({ email: doctorEmail });
  if (!existingDoctorUser) {
    const hashedPassword = await bcrypt.hash('Doctor@123', 10);
    await User.create({
      name: 'Dr. Aarav Patel',
      email: doctorEmail,
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
    });
    console.log('Seeded doctor user: doctor@medislot.com / Doctor@123');
  }

  // Ensure a sample patient login account exists
  const patientEmail = 'patient@medislot.com';
  const existingPatient = await User.findOne({ email: patientEmail });
  if (!existingPatient) {
    const hashedPassword = await bcrypt.hash('Patient@123', 10);
    await User.create({
      name: 'Neha Mehta',
      email: patientEmail,
      password: hashedPassword,
      phone: '9123456780',
      role: 'patient',
    });
    console.log('Seeded patient user: patient@medislot.com / Patient@123');
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
