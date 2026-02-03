/**
 * Landing page: typewriter, No button escape, Yes confetti + redirect.
 */

(function () {
  const questionEl = document.getElementById('question');
  const btnYes = document.getElementById('btnYes');
  const btnNo = document.getElementById('btnNo');
  const buttonsEl = document.getElementById('buttons');
  const confettiCanvas = document.getElementById('confetti');
  const confirmModal = document.getElementById('confirmModal');
  const confirmYesBtn = document.getElementById('confirmYes');
  const confirmThinkBtn = document.getElementById('confirmThink');

  let config = {
    question: 'Will you be my Valentine? 💌',
    yesButton: 'Yes',
    noButtonMessages: ['No', 'Are you sure?', 'Oops 😅', 'Try again!', 'This button is shy 🙈'],
  };

  let socket;
  let noHoverCount = 0;
  let noMessageIndex = 0;
  let pageLoadTime = Date.now();

  // Fetch config then init
  fetch('/api/config')
    .then((r) => r.json())
    .then((data) => {
      if (data.landing) config = { ...config, ...data.landing };
      if (config.noButtonMessages && config.noButtonMessages.length) {
        noMessageIndex = 0;
        btnNo.textContent = config.noButtonMessages[0];
      }
      initSocket();
      startTypewriter();
      createFloatingHearts();
      initButtons();
    })
    .catch(() => {
      initSocket();
      startTypewriter();
      createFloatingHearts();
      initButtons();
    });

  function initSocket() {
    socket = io();
    socket.emit('page_load');
  }

  function startTypewriter() {
    const text = config.question;
    let i = 0;
    questionEl.innerHTML = '';

    function type() {
      if (i < text.length) {
        questionEl.appendChild(document.createTextNode(text[i]));
        i++;
        setTimeout(type, 80 + Math.random() * 40);
      } else {
        const cursor = document.createElement('span');
        cursor.className = 'cursor';
        questionEl.appendChild(cursor);
      }
    }
    type();
  }

  function createFloatingHearts() {
    const container = document.querySelector('.hearts-bg');
    const symbols = ['♥', '💕', '💗'];
    let count = 0;
    const maxHearts = 12;

    function addHeart() {
      if (count >= maxHearts) return;
      count++;
      const el = document.createElement('span');
      el.className = 'heart-float';
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      el.style.left = Math.random() * 100 + '%';
      el.style.animationDuration = 10 + Math.random() * 8 + 's';
      el.style.animationDelay = Math.random() * 5 + 's';
      container.appendChild(el);
      el.addEventListener('animationend', () => {
        el.remove();
        count--;
      });
    }

    addHeart();
    const interval = setInterval(addHeart, 800);
    setTimeout(() => clearInterval(interval), 12000);
  }

  function getNoButtonMessage() {
    const messages = config.noButtonMessages || ['No', 'Are you sure?', 'Try again!'];
    const msg = messages[noMessageIndex % messages.length];
    noMessageIndex++;
    return msg;
  }

  function randomPosition(btn) {
    const padding = 80;
    const maxX = window.innerWidth - btn.offsetWidth - padding * 2;
    const maxY = window.innerHeight - btn.offsetHeight - padding * 2;
    const x = padding + Math.random() * Math.max(0, maxX);
    const y = padding + Math.random() * Math.max(0, maxY);
    return { x, y };
  }

  function initButtons() {
    // No button: never clickable, move on hover/mouse approach, cycle messages
    const rect = btnNo.getBoundingClientRect();
    const spacer = document.createElement('span');
    spacer.className = 'btn-no-spacer';
    spacer.style.width = rect.width + 'px';
    spacer.style.height = rect.height + 'px';
    spacer.setAttribute('aria-hidden', 'true');
    btnNo.parentNode.insertBefore(spacer, btnNo);
    btnNo.style.left = rect.left + 'px';
    btnNo.style.top = rect.top + 'px';
    btnNo.classList.add('moveable');
    btnNo.setAttribute('aria-label', 'No button that moves away');

    const baseSpeed = 150;
    let transitionMs = baseSpeed;

    function moveNoButton() {
      const { x, y } = randomPosition(btnNo);
      btnNo.style.left = x + 'px';
      btnNo.style.top = y + 'px';
      btnNo.style.right = 'auto';
      btnNo.style.bottom = 'auto';
      btnNo.textContent = getNoButtonMessage();
      noHoverCount++;
      socket.emit('no_hover');
      // Speed up after attempts (cap transition at 50ms)
      transitionMs = Math.max(50, baseSpeed - noHoverCount * 8);
      btnNo.style.transitionDuration = transitionMs + 'ms';
    }

    btnNo.addEventListener('mouseenter', moveNoButton);
    btnNo.addEventListener('touchstart', (e) => {
      e.preventDefault();
      moveNoButton();
    });
    btnNo.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      moveNoButton();
    });

    // Yes button: show confirmation modal first (respectful, intentional)
    btnYes.addEventListener('click', () => {
      confirmModal.hidden = false;
      document.body.classList.add('modal-open');
      confirmYesBtn.focus();
    });

    confirmYesBtn.addEventListener('click', () => {
      confirmModal.hidden = true;
      document.body.classList.remove('modal-open');
      socket.emit('yes_clicked');
      fetch('/api/yes', { method: 'POST' })
        .then(() => {
          runConfetti();
          setTimeout(() => { window.location.href = '/love'; }, 1800);
        })
        .catch(() => {
          runConfetti();
          setTimeout(() => { window.location.href = '/love'; }, 1800);
        });
    });

    confirmThinkBtn.addEventListener('click', () => {
      confirmModal.hidden = true;
      document.body.classList.remove('modal-open');
    });
  }

  function runConfetti() {
    const ctx = confettiCanvas.getContext('2d');
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;

    const colors = ['#ff4081', '#e91e63', '#f8bbd9', '#c2185b', '#fff'];
    const pieces = [];
    const count = 80;

    for (let i = 0; i < count; i++) {
      pieces.push({
        x: confettiCanvas.width / 2,
        y: confettiCanvas.height / 2,
        vx: (Math.random() - 0.5) * 12,
        vy: -4 - Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4 + Math.random() * 6,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 20,
      });
    }

    let raf;
    function animate() {
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      let any = false;
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;
        p.rotation += p.rotationSpeed;
        if (p.y < confettiCanvas.height + 20) {
          any = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        }
      });
      if (any) raf = requestAnimationFrame(animate);
      else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
    animate();
  }
})();
