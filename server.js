const path = require('path');
const express = require('express');
const nodemailer = require('nodemailer');

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

app.post('/api/table-reminder', async (req, res) => {
  const { email, reservation } = req.body;

  if (!email || !reservation || !reservation.name || !reservation.time) {
    return res.status(400).json({ error: 'Reserve a table and enter an email first.' });
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Ember & Oak — Table Reminder',
      text: `Hi ${reservation.name}, your table (Party of ${reservation.guests || 2}) is set for ${reservation.time}.`
    });

    res.json({ ok: true, message: 'Email sent!' });
  } catch (err) {
    res.status(500).json({ error: 'Email failed to send.' });
  }
});

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});
