const { Schema, model } = require('mongoose');

exports.User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  otp: { hash: String, purpose: String, expires: Date, sentAt: Date, attempts: Number }
}, { timestamps: true }));

exports.Session = model('Session', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  device: String,
  expires: { type: Date, expires: 0 } // MongoDB deletes expired sessions
}, { timestamps: true }));
