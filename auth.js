const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Session } = require('./models');
const { sendOtp, checkOtp } = require('./otp');

const HOUR = 3600000;
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' };
const text = v => (typeof v === 'string' ? v.trim() : ''); // blocks query injection
const email = v => text(v).toLowerCase();
const strong = p => p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);
const weak = 'Use 8 to 72 characters with letters and numbers';
const fail = (res, message, status = 400) => res.status(status).json({ message });

async function requireAuth(req, res, next) {
  try {
    const { sid } = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    const session = await Session.findById(sid).populate('user');
    if (!session?.user || session.expires < new Date()) throw new Error();
    req.session = session;
    req.user = session.user;
    next();
  } catch {
    fail(res, 'Please log in', 401);
  }
}
const requireRole = role => (req, res, next) =>
  req.user.role === role ? next() : fail(res, 'Access denied', 403);

router.post('/register', async (req, res) => {
  const name = text(req.body.name), mail = email(req.body.email), pass = String(req.body.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(mail)) return fail(res, 'Enter your name and a valid email');
  if (!strong(pass)) return fail(res, weak);
  let user = await User.findOne({ email: mail });
  if (user?.verified) return fail(res, 'That email is already registered');
  user ||= new User({ email: mail });
  Object.assign(user, { name, password: await bcrypt.hash(pass, 12) });
  await user.save();
  await sendOtp(user, 'verify');
  res.json({ message: 'Enter the OTP sent to your email' });
});

// Password is checked too, so nobody can plant a password on your email
router.post('/verify', async (req, res) => {
  const mail = email(req.body.email);
  const found = await User.findOne({ email: mail });
  if (!found || !await bcrypt.compare(String(req.body.password || ''), found.password))
    return fail(res, 'Wrong password or OTP');
  const user = await checkOtp(mail, text(req.body.otp), 'verify');
  if (!user) return fail(res, 'Wrong password or OTP');
  await User.updateOne({ _id: user._id }, { verified: true });
  res.json({ message: 'Email verified. You can log in now' });
});

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: email(req.body.email) });
  if (!user || !await bcrypt.compare(String(req.body.password || ''), user.password))
    return fail(res, 'Wrong email or password', 401);
  if (!user.verified) {
    await sendOtp(user, 'verify');
    return res.status(403).json({ message: 'Verify your email first', verify: true });
  }
  const session = await Session.create({ user: user._id, device: req.get('user-agent'), expires: Date.now() + HOUR });
  const token = jwt.sign({ sid: session.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.cookie('token', token, { ...cookie, maxAge: HOUR }).json({ message: 'Logged in' });
});

router.post('/forgot', async (req, res) => {
  const user = await User.findOne({ email: email(req.body.email) });
  if (user) await sendOtp(user, 'reset');
  res.json({ message: 'If that email is registered, an OTP has been sent' });
});

router.post('/reset', async (req, res) => {
  const pass = String(req.body.password || '');
  if (!strong(pass)) return fail(res, weak);
  const user = await checkOtp(email(req.body.email), text(req.body.otp), 'reset');
  if (!user) return fail(res, 'Wrong or expired OTP');
  await User.updateOne({ _id: user._id }, { password: await bcrypt.hash(pass, 12), verified: true });
  await Session.deleteMany({ user: user._id }); // log out every device
  res.json({ message: 'Password changed. Log in with the new one' });
});

router.get('/me', requireAuth, async (req, res) => {
  const { name, email, role } = req.user;
  const sessions = await Session.find({ user: req.user._id }).select('device createdAt');
  res.json({ name, email, role, sessions });
});

router.post('/logout', requireAuth, async (req, res) => {
  await req.session.deleteOne();
  res.clearCookie('token', cookie).json({ message: 'Logged out' });
});

router.post('/logout-all', requireAuth, async (req, res) => {
  await Session.deleteMany({ user: req.user._id });
  res.clearCookie('token', cookie).json({ message: 'Logged out everywhere' });
});

router.get('/admin/users', requireAuth, requireRole('admin'), async (req, res) => {
  res.json(await User.find().select('name email role verified'));
});

module.exports = router;
