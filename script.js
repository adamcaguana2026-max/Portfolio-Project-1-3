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
    bookings.unshift({ name: name, guests: guests, time: time });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings.slice(0, 5)));
    renderBookings();
  }

  function renderBookings() {
    if (!savedContainer) return;
    const bookings = getBookings();
    if (bookings.length === 0) {
      savedContainer.innerHTML = '';
      return;
    }

    let html = '';
    for (let i = 0; i < bookings.length; i++) {
      const b = bookings[i];
      html += `
        <div class="saved-item">
          <span><strong>${b.name}</strong> &bull; Party of ${b.guests} &bull; ${b.time}</span>
          <button type="button" class="clear-btn" data-index="${i}">Remove</button>
        </div>
      `;
    }
    savedContainer.innerHTML = html;

    const removeButtons = savedContainer.querySelectorAll('.clear-btn');
    for (let i = 0; i < removeButtons.length; i++) {
      removeButtons[i].addEventListener('click', function () {
        const idx = parseInt(this.getAttribute('data-index'), 10);
        const current = getBookings();
        current.splice(idx, 1);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        renderBookings();
      });
    }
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
      reserveForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const name = document.getElementById('guest-name').value.trim();
        const time = document.getElementById('guest-time').value;
        saveBooking(name, 2, time);
        document.getElementById('reserve-confirm').textContent =
          'Table locked in for ' + name + ' at ' + time + ' (saved below).';
        reserveForm.reset();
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
    pageReserveForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const name = document.getElementById('page-guest-name').value.trim();
      const guests = document.getElementById('page-guest-count').value;
      const time = document.getElementById('page-guest-time').value;
      saveBooking(name, guests, time);
      document.getElementById('page-reserve-status').textContent =
        'Table for ' + guests + ' locked in for ' + name + ' (' + time + ').';
      pageReserveForm.reset();
    });
  }
});