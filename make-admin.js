require('dotenv').config();
const mongoose = require('mongoose');
const { User } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const r = await User.updateOne({ email: String(process.argv[2]).toLowerCase() }, { role: 'admin' });
  console.log(r.matchedCount ? 'Now an admin' : 'No such user');
  await mongoose.disconnect();
})();
