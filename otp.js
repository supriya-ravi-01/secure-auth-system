const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { User } = require('./models');

const hash = code => crypto.createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');
const mailer = process.env.SMTP_USER && nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

async function sendOtp(user, purpose) {
  // one code per minute
  if (user.otp?.purpose === purpose && Date.now() - user.otp.sentAt < 60000) return;
  const code = String(crypto.randomInt(100000, 1000000));
  user.otp = { hash: hash(code), purpose, expires: Date.now() + 10 * 60000, sentAt: Date.now(), attempts: 0 };
  await user.save();
  if (mailer) {
    mailer.sendMail({ from: process.env.SMTP_USER, to: user.email, subject: 'Your OTP',
      text: `Your code is ${code}. It expires in 10 minutes.` }).catch(e => console.error(e.message));
  } else if (process.env.NODE_ENV === 'development') {
    console.log(`OTP for ${user.email}: ${code}`);
  }
}

// Allows 5 guesses; the code works only once
async function checkOtp(email, code, purpose) {
  const user = await User.findOneAndUpdate(
    { email, 'otp.purpose': purpose, 'otp.expires': { $gt: new Date() }, 'otp.attempts': { $lt: 5 } },
    { $inc: { 'otp.attempts': 1 } }, { new: true });
  if (!user || user.otp.hash !== hash(code)) return null;
  const used = await User.updateOne({ _id: user._id, 'otp.hash': user.otp.hash }, { $unset: { otp: 1 } });
  return used.modifiedCount ? user : null;
}

module.exports = { sendOtp, checkOtp };
