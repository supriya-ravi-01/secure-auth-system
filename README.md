# Secure User Authentication System
Node.js, Express, MongoDB.

## Run
1. Install Node.js 18+ and MongoDB (or use a MongoDB Atlas connection string).
2. `npm install`
3. Copy `.env.example` to `.env` and set `JWT_SECRET` (and `MONGO_URI`).
4. `npm start`, then open http://localhost:5000
5. In development the OTP prints in the terminal. For real email, set `SMTP_USER` to your Gmail and `SMTP_PASS` to a Gmail App Password.
6. Admin: register first, then `npm run make-admin -- you@example.com`

## Security
- Passwords hashed with bcrypt
- JWT in an HttpOnly, SameSite=Strict cookie, expires in 1 hour
- Sessions stored in MongoDB, so logout really revokes the token
- OTP: hashed, 10 minute expiry, 5 attempts, single use
- Role-based authorization (user, admin)
- Rate limiting, Helmet headers, input type checks
