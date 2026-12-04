const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.Mixed,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true,
      default: 'Guest',
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    date: {
      type: String,
      required: [true, 'Reservation date is required'],
    },
    time: {
      type: String,
      required: [true, 'Time slot is required'],
    },
    partySize: {
      type: String,
      required: [true, 'Party size is required'],
    },
    seatingPreference: {
      type: String,
      default: 'Indoor',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled'],
      default: 'Confirmed',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Reservation', reservationSchema);
