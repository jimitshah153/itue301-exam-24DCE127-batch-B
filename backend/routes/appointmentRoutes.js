const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_TRANSITIONS = ['booked', 'checked-in', 'in-consultation', 'completed'];

function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

// POST /api/v1/appointments (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
      const normalizedDate = req.normalizedDate;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: !doctor
            ? 'Selected doctor does not exist.'
            : 'Selected doctor is currently unavailable.',
        });
      }

      const existingBooking = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existingBooking) {
        return res.status(409).json({
          success: false,
          message: `Time slot ${timeSlot} on ${normalizedDate.toISOString().split('T')[0]} is already booked for ${doctor.name}.`,
        });
      }

      // Compute fee on server; ignore any fee sent by client
      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const appointment = await Appointment.create({
        appointmentNo: generateAppointmentNo(),
        patientId: req.user.id,
        doctorId: doctor._id,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      // Emit event asynchronously without delaying HTTP 201 response
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      });

      const populated = await Appointment.findById(appointment._id).populate(
        'doctorId',
        'name specialization'
      );

      return res.status(201).json({
        success: true,
        message: 'Appointment booked successfully.',
        appointment: populated,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my (Patient only)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked appointments can be cancelled (current status: ${appointment.status}).`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    const populated = await Appointment.findById(appointment._id).populate(
      'doctorId',
      'name specialization'
    );

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment: populated,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only)
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found.',
        });
      }

      const currentIdx = STATUS_TRANSITIONS.indexOf(appointment.status);
      if (currentIdx === -1 || currentIdx === STATUS_TRANSITIONS.length - 1) {
        return res.status(400).json({
          success: false,
          message: `Appointment with status '${appointment.status}' cannot be advanced further.`,
        });
      }

      const nextStatus = STATUS_TRANSITIONS[currentIdx + 1];
      if (req.body.status !== undefined && req.body.status !== nextStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${appointment.status}' to '${req.body.status}'. Next valid status is '${nextStatus}'.`,
        });
      }

      appointment.status = nextStatus;
      await appointment.save();

      const populated = await Appointment.findById(appointment._id).populate(
        'doctorId',
        'name specialization'
      );

      return res.status(200).json({
        success: true,
        message: `Appointment status updated to '${nextStatus}'.`,
        appointment: populated,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
