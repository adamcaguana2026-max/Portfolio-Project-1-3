require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const app = express();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});
pool.query('SELECT NOW()')
  .then(() => console.log('Connected to Neon PostgreSQL!'))
  .catch((error) => console.error('Neon connection error:', error.message));

app.use(express.json());
app.use(express.static(__dirname));
// Get shared reservation availability without exposing guest details
app.get('/api/reservations/availability', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT res_time, COUNT(*)::int AS count
      FROM reservations
      GROUP BY res_time
      ORDER BY res_time ASC
    `);

    return res.json({
      ok: true,
      availability: result.rows
    });

  } catch (error) {
    console.error('Availability fetch error:', error.message);

    return res.status(500).json({
      error: 'Could not load reservation availability.'
    });
  }
});
// Create a reservation in Neon (maximum 5 per time slot)
app.post('/api/reservations', async (req, res) => {
  const { name, guests, time } = req.body || {};
  const guestCount = Number(guests);

  if (
    !name ||
    !name.trim() ||
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 12 ||
    !time ||
    !time.trim()
  ) {
    return res.status(400).json({
      error: 'Please provide a valid name, guest count, and time.'
    });
  }

  let client;

  try {
    client = await pool.connect();

    await client.query('BEGIN');

    // Prevent simultaneous bookings from exceeding the limit
    await client.query(
      'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
      [time]
    );

    const result = await client.query(
      'SELECT COUNT(*)::int AS count FROM reservations WHERE res_time = $1',
      [time]
    );

    if (result.rows[0].count >= 5) {
      await client.query('ROLLBACK');

      return res.status(409).json({
        error: 'Sorry, this time slot is fully booked.'
      });
    }

    const reservation = await client.query(
      `INSERT INTO reservations (guest_name, guests, res_time)
       VALUES ($1, $2, $3)
       RETURNING id, guest_name, guests, res_time, created_at`,
      [name.trim(), guestCount, time.trim()]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      ok: true,
      reservation: reservation.rows[0]
    });

  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    console.error('Reservation database error:', error.message);

    return res.status(500).json({
      error: 'Could not save your reservation. Please try again.'
    });

  } finally {
    if (client) client.release();
  }
});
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
