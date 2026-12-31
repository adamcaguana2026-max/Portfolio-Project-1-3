
const express = require('express');

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

app.post('/api/table-reminder', async (req, res) => {
  const { email, reservation } = req.body || {};

  // Validate the reservation
  if (
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !reservation ||
    !reservation.name ||
    !reservation.time
  ) {
    return res.status(400).json({
      error: 'Reserve a table and enter a valid email first.'
    });
  }

  // Make sure Render has the required environment variables
  if (!process.env.SENDLIBERTY_API_KEY || !process.env.SL_FROM) {
    console.error('Missing Sendliberty environment variables.');

    return res.status(500).json({
      error: 'Email service is not configured yet.'
    });
  }

  try {
    const response = await fetch('https://sendliberty.com/api/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SENDLIBERTY_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.SL_FROM,
        to: email,
        subject: 'Ember & Oak — Table Reminder',
        text: `Hi ${reservation.name}, your table (Party of ${reservation.guests || 2}) is set for ${reservation.time}. We look forward to seeing you!`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #222; padding: 20px;">
            <h2 style="color: #a8793e;">Ember &amp; Oak</h2>
            <h3>Your table is confirmed!</h3>
            <p>Hi ${String(reservation.name).replace(/[&<>"']/g, '')},</p>
            <p>Your reservation details:</p>
            <p><strong>Guests:</strong> ${Number(reservation.guests) || 2}</p>
            <p><strong>Time:</strong> ${String(reservation.time).replace(/[&<>"']/g, '')}</p>
            <p>We look forward to welcoming you!</p>
          </div>
        `
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error('Sendliberty error:', response.status, data);

      return res.status(502).json({
        error: 'The email service could not send your reminder. Please try again.'
      });
    }

    console.log('Reservation reminder accepted by Sendliberty.');

    return res.json({
      ok: true,
      message: 'Email sent!'
    });

  } catch (error) {
    console.error('Reminder request failed:', error.message);

    return res.status(500).json({
      error: 'Could not connect to the email service. Please try again.'
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
