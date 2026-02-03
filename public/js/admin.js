/**
 * Valentine Admin Dashboard
 * Analytics as a story: metrics, timeline, engagement insight, typing stats, chat.
 * Formatted dates, export, reset, dark mode.
 */

(function () {
  const loginScreen = document.getElementById('loginScreen');
  const dashboardScreen = document.getElementById('dashboardScreen');
  const loginForm = document.getElementById('loginForm');
  const adminPassword = document.getElementById('adminPassword');
  const loginError = document.getElementById('loginError');
  const logoutBtn = document.getElementById('logoutBtn');
  const dashboardDatetime = document.getElementById('dashboardDatetime');
  const metricCards = document.getElementById('metricCards');
  const engagementCard = document.getElementById('engagementCard');
  const insightIcon = document.getElementById('insightIcon');
  const insightTitle = document.getElementById('insightTitle');
  const insightText = document.getElementById('insightText');
  const typingStats = document.getElementById('typingStats');
  const chatLog = document.getElementById('chatLog');
  const adminReplyInput = document.getElementById('adminReplyInput');
  const adminSendBtn = document.getElementById('adminSendBtn');
  const exportJsonBtn = document.getElementById('exportJsonBtn');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const resetBtn = document.getElementById('resetBtn');
  const darkModeBtn = document.getElementById('darkModeBtn');

  let socket;
  let currentData = null;

  // ---------- Formatting helpers ----------
  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${date} • ${time}`;
  }

  function formatRelative(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const now = Date.now();
    const diffMs = now - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor(diffMs / 1000);
    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  }

  function formatDurationSeconds(totalSeconds) {
    if (totalSeconds == null || totalSeconds < 0) return '0:00';
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatDurationMs(ms) {
    if (ms == null || ms < 0) return '—';
    const secs = Math.round(ms / 1000);
    if (secs < 60) return `${secs}s`;
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // ---------- Live clock ----------
  function updateClock() {
    const now = new Date();
    const date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    dashboardDatetime.textContent = `${date} • ${time}`;
    dashboardDatetime.setAttribute('datetime', now.toISOString());
  }

  // ---------- Metric cards (with icons, hover) ----------
  const METRIC_CONFIG = [
    { key: 'hasClickedYes', label: 'Clicked Yes?', icon: '💗', format: (v) => (v ? 'Yes 💕' : 'Not yet'), liveKey: true },
    { key: 'noButtonHoverCount', label: 'Hover Count', icon: '👆', format: (v) => String(v ?? 0) },
    { key: 'timeSpentSeconds', label: 'Time on site', icon: '⏱', format: (v) => formatDurationSeconds(v) },
    { key: 'isTyping', label: 'Typing status', icon: '✍️', format: (v) => (v ? 'Typing…' : 'Idle'), liveKey: true },
    { key: 'chatOpened', label: 'Chat opened?', icon: '💬', format: (v) => (v ? 'Yes' : 'No') },
  ];

  function renderMetricCards(data) {
    metricCards.innerHTML = METRIC_CONFIG.map(({ key, label, icon, format, liveKey }) => {
      const value = data[key];
      const display = format(value);
      const isLive = liveKey && value;
      return `
        <div class="card">
          <span class="card-icon" aria-hidden="true">${icon}</span>
          <span class="card-label">${label}</span>
          <span class="card-value${isLive ? ' live' : ''}">${display}</span>
        </div>
      `;
    }).join('');
  }

  // ---------- Engagement insight (derived) ----------
  function getEngagementInsight(data) {
    if (!data) return { level: 'Waiting', icon: '💭', text: 'Waiting for session data…' };
    const yes = data.hasClickedYes;
    const time = data.timeSpentSeconds || 0;
    const chat = data.chatOpened;
    const messages = (data.chatMessages || []).filter((m) => m.from === 'visitor').length;
    const hovers = data.noButtonHoverCount || 0;

    if (!yes && time < 10 && !chat) {
      return { level: 'Just started', icon: '👋', text: 'Session just began. They haven’t explored much yet.' };
    }
    if (!yes && hovers > 0) {
      return { level: 'Exploring', icon: '🌸', text: 'They’re playing with the No button — curious and engaged with the page.' };
    }
    if (yes && !chat && time < 30) {
      return { level: 'Happy yes', icon: '💕', text: 'They said yes quickly. Reading your message now.' };
    }
    if (yes && chat && messages === 0) {
      return { level: 'Engaged', icon: '💗', text: 'They opened the chat. Taking their time — no pressure.' };
    }
    if (yes && chat && messages > 0) {
      return { level: 'High', icon: '💗', text: 'User explored the page, spent time, and initiated conversation.' };
    }
    if (yes && time > 60) {
      return { level: 'Reflective', icon: '💗', text: 'They’re spending time on the page. Reading and taking it in.' };
    }
    return { level: 'Moderate', icon: '💗', text: 'Steady engagement. They’re moving at their own pace.' };
  }

  function renderEngagement(data) {
    const insight = getEngagementInsight(data);
    insightIcon.textContent = insight.icon;
    insightTitle.textContent = `Engagement level: ${insight.level} ${insight.icon}`;
    insightText.textContent = insight.text;
  }

  // ---------- Typing analytics ----------
  function renderTypingStats(data) {
    if (!data) return;
    const sessions = data.typingSessionsCount ?? 0;
    const totalMs = data.typingDurationTotalMs ?? 0;
    const avgMs = sessions > 0 ? Math.round(totalMs / sessions) : 0;
    const lastAt = data.lastTypingAt ? formatRelative(data.lastTypingAt) : '—';
    const current = data.isTyping ? 'Typing…' : 'Idle';

    typingStats.innerHTML = `
      <div class="typing-stat">
        <span class="typing-stat-label">Current state</span>
        <span class="typing-stat-value${data.isTyping ? ' live' : ''}">${current}</span>
      </div>
      <div class="typing-stat">
        <span class="typing-stat-label">Last typing activity</span>
        <span class="typing-stat-value">${lastAt}</span>
      </div>
      <div class="typing-stat">
        <span class="typing-stat-label">Total typing sessions</span>
        <span class="typing-stat-value">${sessions}</span>
      </div>
      <div class="typing-stat">
        <span class="typing-stat-label">Avg. session duration</span>
        <span class="typing-stat-value">${formatDurationMs(avgMs)}</span>
      </div>
    `;
  }

  // ---------- Chat bubbles (visitor vs admin, read-only for visitor) ----------
  function appendChatBubble(msg) {
    const isVisitor = msg.from === 'visitor';
    const role = isVisitor ? 'visitor' : 'admin';
    const timeStr = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    const el = document.createElement('div');
    el.className = `chat-msg ${role}`;
    el.innerHTML = `<span class="chat-msg-text">${escapeHtml(msg.text || '')}</span><div class="chat-msg-time">${timeStr}</div>`;
    chatLog.appendChild(el);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderChatLog(messages) {
    chatLog.innerHTML = '';
    (messages || []).forEach(appendChatBubble);
  }

  // ---------- Main render ----------
  function renderAnalytics(data) {
    currentData = data;
    if (!data) return;

    renderMetricCards(data);
    renderEngagement(data);
    renderTypingStats(data);
    renderChatLog(data.chatMessages || []);
  }

  // ---------- Export ----------
  function exportJson() {
    if (!currentData) return;
    const blob = new Blob([JSON.stringify(currentData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valentine-session-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    if (!currentData || !currentData.chatMessages) return;
    const rows = [
      ['Timestamp', 'From', 'Message'],
      ...currentData.chatMessages.map((m) => [
        m.timestamp || '',
        m.from || '',
        (m.text || '').replace(/"/g, '""'),
      ].map((c) => `"${c}"`).join(',')),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valentine-chat-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Reset session ----------
  function resetSession() {
    if (!confirm('Clear all session data? This cannot be undone.')) return;
    fetch('/api/admin/reset', { method: 'POST' })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          currentData = null;
          renderAnalytics({
            hasClickedYes: false,
            noButtonHoverCount: 0,
            pageLoadTime: null,
            timeSpentSeconds: 0,
            chatOpened: false,
            isTyping: false,
            chatMessages: [],
            sessionEvents: [],
            lastTypingAt: null,
            typingSessionsCount: 0,
            typingDurationTotalMs: 0,
          });
        }
      });
  }

  // ---------- Dark mode ----------
  function initDarkMode() {
    const saved = localStorage.getItem('valentine_admin_dark');
    if (saved === '1') document.body.classList.add('dark');
    darkModeBtn.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
    darkModeBtn.title = document.body.classList.contains('dark') ? 'Light mode' : 'Dark mode';
  }

  function toggleDarkMode() {
    document.body.classList.toggle('dark');
    localStorage.setItem('valentine_admin_dark', document.body.classList.contains('dark') ? '1' : '0');
    darkModeBtn.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
    darkModeBtn.title = document.body.classList.contains('dark') ? 'Light mode' : 'Dark mode';
  }

  // ---------- Auth & socket ----------
  function showDashboard() {
    loginScreen.hidden = true;
    dashboardScreen.hidden = false;
    loginError.hidden = true;
    updateClock();
    setInterval(updateClock, 1000);
  }

  function showLogin() {
    loginScreen.hidden = false;
    dashboardScreen.hidden = true;
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const password = adminPassword.value.trim();
    fetch('/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          showDashboard();
          adminPassword.value = '';
          sessionStorage.setItem('admin_token', password);
          connectSocket(password);
          fetch('/api/analytics').then((res) => res.json()).then(renderAnalytics);
        } else {
          loginError.textContent = 'Wrong password.';
          loginError.hidden = false;
        }
      })
      .catch(() => {
        loginError.textContent = 'Something went wrong.';
        loginError.hidden = false;
      });
  });

  logoutBtn.addEventListener('click', () => {
    fetch('/admin/logout', { method: 'POST' }).then(() => {
      sessionStorage.removeItem('admin_token');
      showLogin();
      if (socket) socket.disconnect();
    });
  });

  function connectSocket(password) {
    socket = io();
    socket.emit('admin_auth', password);
    socket.on('analytics', renderAnalytics);
    socket.on('chat_message', appendChatBubble);

    adminSendBtn.addEventListener('click', sendAdminMessage);
    adminReplyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendAdminMessage(); }
    });
  }

  function sendAdminMessage() {
    const text = (adminReplyInput && adminReplyInput.value || '').trim();
    if (!text || !socket) return;
    socket.emit('chat_message', { text });
    adminReplyInput.value = '';
  }

  // ---------- Controls ----------
  exportJsonBtn.addEventListener('click', exportJson);
  exportCsvBtn.addEventListener('click', exportCsv);
  resetBtn.addEventListener('click', resetSession);
  darkModeBtn.addEventListener('click', toggleDarkMode);

  initDarkMode();

  // ---------- Restore session ----------
  fetch('/api/analytics')
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((data) => {
      showDashboard();
      updateClock();
      setInterval(updateClock, 1000);
      renderAnalytics(data);
      const token = sessionStorage.getItem('admin_token');
      if (token) connectSocket(token);
    })
    .catch(() => {});
})();
