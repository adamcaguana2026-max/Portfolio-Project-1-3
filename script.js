document.addEventListener('DOMContentLoaded', function () {
  // 1. Mobile navigation toggle
  const mobileToggle = document.getElementById('mobile-toggle');
  const navLinks = document.getElementById('nav-links');

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', function () {
      navLinks.classList.toggle('open');
    });
  }

  // 2. Smooth scroll for anchor links (+ close mobile menu on click)
  const links = document.querySelectorAll('a[href^="#"]');
  for (let i = 0; i < links.length; i++) {
    links[i].addEventListener('click', function (event) {
      const targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetSection = document.querySelector(targetId);
      if (targetSection) {
        event.preventDefault();
        targetSection.scrollIntoView({ behavior: 'smooth' });
        if (navLinks) navLinks.classList.remove('open');
      }
    });
  }

  // 3. Saved reservations helper (persists across page reloads)
  
  // 3. Saved reservations helper
  const STORAGE_KEY = 'ember_oak_reservations';
  const savedContainer = document.getElementById('saved-reservations');

  function getBookings() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveBooking(name, guests, time) {
    const bookings = getBookings();
    bookings.unshift({ name, guests, time });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings.slice(0, 5)));
    renderBookings();
  }

  async function loadAvailability() {
    if (!savedContainer) return;

    try {
      const response = await fetch('/api/reservations/availability');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not load availability.');
      }

      const times = [
        '5:00 PM — Early Bird',
        '6:30 PM — Hearth Table',
        '7:45 PM — Chef Counter',
        '9:00 PM — Late Ember',
        '11:00 PM — Lights out'
      ];

      savedContainer.innerHTML = `
        <h3>Live Table Availability</h3>
        ${times.map(time => {
          const slot = data.availability.find(item => item.res_time === time);
          const count = slot ? Number(slot.count) : 0;

          return `
            <div class="saved-item">
              <span>${time}</span>
              <strong>${count}/5 booked</strong>
            </div>
          `;
        }).join('')}
      `;
    } catch (error) {
      savedContainer.textContent = 'Availability is temporarily unavailable.';
      console.error('Availability error:', error);
    }
  }

  async function createBooking(name, guests, time) {
    const response = await fetch('/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, guests, time })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Could not reserve your table.');
    }

    const saved = data.reservation;
    const booking = {
      id: saved.id,
      name: saved.guest_name,
      guests: saved.guests,
      time: saved.res_time
    };

    const bookings = getBookings();
    bookings.unshift(booking);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(bookings.slice(0, 5))
    );

    renderBookings();
    return booking;
  }

  function renderBookings() {
    loadAvailability();
  }

  renderBookings();

  // 4. Reusable modal popup
  const modal = document.createElement('div');
  modal.id = 'ember-modal';
  modal.style.display = 'none';
  modal.style.position = 'fixed';
  modal.style.top = '0';
  modal.style.left = '0';
  modal.style.width = '100%';
  modal.style.height = '100%';
  modal.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
  modal.style.justifyContent = 'center';
  modal.style.alignItems = 'center';
  modal.style.zIndex = '999';

  modal.innerHTML = `
    <div style="background:#181613; border:1px solid #cfa86e; padding:28px; max-width:440px; width:90%; color:#f5f2eb; position:relative;">
      <button id="close-modal" aria-label="Close modal" style="position:absolute; top:12px; right:14px; background:none; border:none; color:#cfa86e; font-size:20px; cursor:pointer;">&times;</button>
      <h2 id="modal-title" style="font-family:'Playfair Display', serif; color:#cfa86e; margin-bottom:10px;"></h2>
      <p id="modal-text" style="color:#b8b2a6; font-size:14px; line-height:1.5; margin-bottom:18px;"></p>
      <div id="modal-extra"></div>
    </div>
  `;

  document.body.appendChild(modal);

  const modalTitle = document.getElementById('modal-title');
  const modalText = document.getElementById('modal-text');
  const modalExtra = document.getElementById('modal-extra');
  const closeModalBtn = document.getElementById('close-modal');

  function openModal(title, text, extraHtml) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  modalExtra.innerHTML = extraHtml || '';
  modal.style.display = 'flex';

  const reserveForm = document.getElementById('reserve-form');

  if (reserveForm) {
    reserveForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const name = document.getElementById('guest-name').value.trim();
      const time = document.getElementById('guest-time').value;
      const confirmMessage = document.getElementById('reserve-confirm');

      confirmMessage.textContent = 'Submitting reservation...';

      try {
        await createBooking(name, 2, time);

        confirmMessage.textContent =
          'Table locked in for ' + name + ' at ' + time + '!';

        reserveForm.reset();

      } catch (error) {
        confirmMessage.textContent =
          error.message || 'Could not reserve your table. Please try again.';
      }
    });
  }
}
    

 function closeModal() {
    modal.style.display = 'none';
  }

  closeModalBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', function (event) {
    if (event.target === modal) closeModal();
  });

  // 5. "View Build Notes" button (portfolio case study popup)
  const caseStudyBtn = document.getElementById('case-study-btn');
  if (caseStudyBtn) {
    caseStudyBtn.addEventListener('click', function () {
      openModal(
        'Build Notes — Ember & Oak',
        'A fictional wood-fired restaurant concept built from scratch with zero frameworks.',
        `
          <ul style="color:#f5f2eb; font-size:13px; line-height:1.8; padding-left:18px;">
            <li><strong>Stack:</strong> Semantic HTML5, Flexbox CSS3, Vanilla JS</li>
            <li><strong>Features:</strong> Sticky navbar, mobile menu toggle, reusable modal, smooth scrolling</li>
            <li><strong>Persistence:</strong> Reservations saved in <code>localStorage</code> with delete support</li>
            <li><strong>Design:</strong> Dark theme with warm accents</li>
            <li><strong>Responsive:</strong> Created by Adam Caguana, a dedicated 12 year old programmer.</li>
          </ul>
        `
      );
    });
  }

  // 6. "Watch Our Story" button
  const storyBtn = document.getElementById('watch-story-btn');
  if (storyBtn) {
    storyBtn.addEventListener('click', function () {
      openModal(
        'Our Story',
        'Seasoned oak, live fire, and zero shortcuts. Ember & Oak started as a late-night speedrun concept and turned into a wood-fired dining flex.',
        '<p style="color:#cfa86e; font-size:12px; letter-spacing:1.5px; text-transform:uppercase;">Video reel placeholder</p>'
      );
    });
  }

  // 7. "Reserve a Table" button in the navbar
  const reserveBtn = document.querySelector('.nav-cta .btn-primary');
  if (reserveBtn) {
    reserveBtn.addEventListener('click', function (event) {
      event.preventDefault();
      openModal(
        'Reserve a Table',
        'Pick a time slot for Ember & Oak:',
        `
          <form id="reserve-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="text" id="guest-name" placeholder="Your name" required style="padding:10px; background:#11100e; border:1px solid #3a352c; color:#f5f2eb;">
            <select id="guest-time" style="padding:10px; background:#11100e; border:1px solid #3a352c; color:#f5f2eb;">
              <option>6:30 PM — Hearth Table</option>
              <option>7:45 PM — Chef Counter</option>
              <option>9:00 PM — Late Ember</option>
            </select>
            <button type="submit" style="padding:12px; background:#cfa86e; color:#11100e; border:none; font-weight:bold; cursor:pointer; text-transform:uppercase; letter-spacing:1.5px;">Confirm Table</button>
          </form>
          <p id="reserve-confirm" style="color:#cfa86e; font-size:13px; margin-top:12px;"></p>
        `
      );
    });
  }

  // 8. Inline reservation form on the page
  
const pageReserveForm = document.getElementById('page-reserve-form');

if (pageReserveForm) {
  pageReserveForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const name = document.getElementById('page-guest-name').value.trim();
    const guests = document.getElementById('page-guest-count').value;
    const time = document.getElementById('page-guest-time').value;
    const status = document.getElementById('page-reserve-status');

    status.textContent = 'Submitting reservation...';

    try {
      await createBooking(name, guests, time);

      status.textContent =
        'Table for ' + guests + ' locked in for ' + name + ' (' + time + ').';

      pageReserveForm.reset();

    } catch (error) {
      status.textContent =
        error.message || 'Could not reserve your table. Please try again.';
    }
  });
}


  // 9. Smooth transition on load/refresh for top hero image only
  const heroImg = document.querySelector('.hero-image img');

  if (heroImg) {
    function showHeroImage() {
      requestAnimationFrame(function () {
        heroImg.classList.add('is-visible');
      });
    }

    if (heroImg.complete) {
      showHeroImage();
    } else {
      heroImg.addEventListener('load', showHeroImage, { once: true });
      heroImg.addEventListener('error', showHeroImage, { once: true });
    }
  }

  // 10. Newsletter & table reminder signup (requires a saved table first)
  const REMINDER_KEY = 'ember_oak_table_reminders';
  let newsletterForm = document.getElementById('newsletter-form');

  if (!newsletterForm) {
    const wrapper = document.createElement('section');
    wrapper.id = 'newsletter-section';
    wrapper.style.padding = '32px 20px';
    wrapper.style.maxWidth = '520px';
    wrapper.style.margin = '0 auto';
    wrapper.style.color = '#f5f2eb';

    wrapper.innerHTML = `
      <h3 style="font-family:'Playfair Display', serif; color:#cfa86e; margin-bottom:8px;">Table Updates &amp; Newsletter</h3>
      <p style="color:#b8b2a6; font-size:14px; margin-bottom:12px;">Reserve a table first, then enter your email to get your table reminder.</p>
      <form id="newsletter-form" style="display:flex; gap:8px; flex-wrap:wrap;">
        <input type="email" id="newsletter-email" placeholder="you@example.com" required style="flex:1; min-width:200px; padding:10px; background:#11100e; border:1px solid #3a352c; color:#f5f2eb;">
        <button type="submit" style="padding:10px 18px; background:#cfa86e; color:#11100e; border:none; font-weight:bold; cursor:pointer;">Join</button>
      </form>
      <p id="newsletter-status" style="color:#cfa86e; font-size:13px; margin-top:10px;"></p>
    `;

    const targetParent = savedContainer ? savedContainer.parentElement : document.body;
    targetParent.appendChild(wrapper);
    newsletterForm = document.getElementById('newsletter-form');
  }

  const newsletterStatus = document.getElementById('newsletter-status') || document.createElement('p');

  function saveReminderRequest(email, booking) {
    try {
      const existing = JSON.parse(localStorage.getItem(REMINDER_KEY)) || [];
      existing.unshift({
        email: email,
        reservation: booking,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem(REMINDER_KEY, JSON.stringify(existing.slice(0, 10)));
    } catch (e) {
      // Ignore storage errors
    }
  }

  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const emailInput = document.getElementById('newsletter-email');
      const email = emailInput ? emailInput.value.trim() : '';
      const bookings = getBookings();

      if (!email) return;

      if (bookings.length === 0) {
        newsletterStatus.textContent =
          'You need to reserve a table first before signing up for table reminders.';
        return;
      }

      const latestBooking = bookings[0];
      saveReminderRequest(email, latestBooking);
      newsletterStatus.textContent = 'Sending reminder...';

      fetch('/api/table-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, reservation: latestBooking })
      })
        .then((res) => res.json())
        .then((data) => {
          newsletterStatus.textContent = data.ok
            ? 'Sent reminder to ' + email + ' for ' + latestBooking.name + ' (' + latestBooking.time + ').'
            : (data.error || 'Could not send email.');
        })
        .catch(() => {
          newsletterStatus.textContent = 'Start node server.js and open http://localhost:3000 first.';
        });

      newsletterForm.reset();
    });
  }
});
