/**
 * Love page: message, music, optional floating chat popup.
 * Chat is only accessible after "Yes"; user must open it (never auto-open).
 * Intro line on first open; typing indicator with dots; smooth transitions.
 */

(function () {
  const headlineEl = document.getElementById('headline');
  const messageEl = document.getElementById('message');
  const musicToggle = document.getElementById('musicToggle');
  const bgMusic = document.getElementById('bgMusic');
  const chatFabWrapper = document.getElementById('chatFabWrapper');
  const chatFab = document.getElementById('chatFab');
  const chatPopup = document.getElementById('chatPopup');
  const chatPopupClose = document.getElementById('chatPopupClose');
  const chatMessages = document.getElementById('chatMessages');
  const typingIndicator = document.getElementById('typingIndicator');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  const COOKIE_NAME = 'valentine_yes';
  const UNLOCK_DELAY_MS = 3000;
  const INTRO_MESSAGE = "I'm really glad you said yes. Take your time — I'm listening. 💗";

  let socket;
  let timeSpentInterval;
  let pageLoadTime = Date.now();
  let chatHistory = [];
  let chatOpenedOnce = false;
  let introShown = false;

  if (!document.cookie.includes(COOKIE_NAME + '=')) {
    window.location.replace('/');
    throw new Error('redirect');
  }

  fetch('/api/config')
    .then((r) => r.json())
    .then((data) => {
      const loveConfig = data?.lovePage || {};
      if (loveConfig.headline) headlineEl.textContent = loveConfig.headline;
      if (loveConfig.message) messageEl.textContent = loveConfig.message;
      const delay = loveConfig.chatUnlockDelayMs ?? UNLOCK_DELAY_MS;
      initSocket();
      startTimeTracking();
      initMusic();
      showChatFabAfter(delay);
      initChatPopup();
    })
    .catch(() => {
      initSocket();
      startTimeTracking();
      initMusic();
      showChatFabAfter(UNLOCK_DELAY_MS);
      initChatPopup();
    });

  function initSocket() {
    socket = io();
    socket.on('chat_message', (msg) => {
      appendBubble(msg.text, msg.timestamp, msg.from === 'visitor' ? 'me' : 'them');
    });
    socket.on('chat_history', (messages) => {
      chatHistory = messages || [];
    });
    socket.on('user_typing', (typing) => {
      typingIndicator.hidden = !typing;
    });
    socket.emit('request_chat_history');
  }

  function startTimeTracking() {
    socket.emit('page_load');
    timeSpentInterval = setInterval(() => {
      socket.emit('time_update', Math.floor((Date.now() - pageLoadTime) / 1000));
    }, 5000);
  }

  function initMusic() {
    musicToggle.addEventListener('click', () => {
      if (bgMusic.paused) {
        bgMusic.play().catch(() => {});
        musicToggle.classList.remove('muted');
        musicToggle.querySelector('.label').textContent = 'Music on';
      } else {
        bgMusic.pause();
        musicToggle.classList.add('muted');
        musicToggle.querySelector('.label').textContent = 'Music off';
      }
    });
    musicToggle.querySelector('.label').textContent = 'Music off';
    musicToggle.classList.add('muted');
  }

  function showChatFabAfter(ms) {
    setTimeout(() => {
      chatFabWrapper.hidden = false;
      chatFabWrapper.classList.add('tooltip-visible');
    }, ms);
  }

  function appendBubble(text, timestamp, who) {
    if (!text || !String(text).trim()) return;
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble ' + who;
    const timeStr = timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    bubble.innerHTML = '<span class="msg-text"></span><div class="msg-time"></div>';
    bubble.querySelector('.msg-text').textContent = text;
    bubble.querySelector('.msg-time').textContent = timeStr;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendIntro() {
    if (introShown) return;
    introShown = true;
    const el = document.createElement('div');
    el.className = 'msg-system';
    el.textContent = INTRO_MESSAGE;
    chatMessages.appendChild(el);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function renderStoredHistory() {
    chatHistory.forEach((msg) => {
      appendBubble(msg.text, msg.timestamp, msg.from === 'visitor' ? 'me' : 'them');
    });
    chatHistory = [];
  }

  function openPopup() {
    if (!chatOpenedOnce) {
      chatOpenedOnce = true;
      chatFabWrapper.classList.add('opened-once');
      socket.emit('chat_opened');
      appendIntro();
      renderStoredHistory();
    }
    chatFabWrapper.classList.remove('tooltip-visible');
    chatPopup.hidden = false;
    chatPopup.classList.add('is-open');
    chatInput.focus();
  }

  function closePopup() {
    chatPopup.classList.remove('is-open');
    chatPopup.hidden = true;
  }

  function initChatPopup() {
    const chatTooltip = document.getElementById('chatTooltip');

    chatFab.addEventListener('click', openPopup);

    if (chatTooltip) {
      chatTooltip.addEventListener('click', (e) => {
        e.stopPropagation();
        chatFabWrapper.classList.remove('tooltip-visible');
      });
    }

    chatPopupClose.addEventListener('click', closePopup);

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      socket.emit('chat_message', { text, from: 'visitor' });
      chatInput.value = '';
      socket.emit('typing_stop');
      // Message will appear when server echoes to all (including sender)
    });

    let typingTimeout;
    chatInput.addEventListener('input', () => {
      socket.emit('typing_start');
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => socket.emit('typing_stop'), 1500);
    });
  }
})();
