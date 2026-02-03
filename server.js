/**
 * Valentine Proposal - Backend
 * Express + Socket.IO server with in-memory analytics and chat.
 */

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');
const config = require('./config');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(cookieParser());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const state = {
  hasClickedYes: false,
  noButtonHoverCount: 0,
  pageLoadTime: null,
  timeSpentSeconds: 0,
  chatOpened: false,
  isTyping: false,
  chatMessages: [],
  visitorId: null,
  sessionEvents: [],
  lastTypingAt: null,
  typingSessionsCount: 0,
  typingDurationTotalMs: 0,
  typingStartedAt: null,
};

const YES_COOKIE = 'valentine_yes';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/love', (req, res) => {
  if (!req.cookies || !req.cookies[YES_COOKIE]) {
    return res.redirect(302, '/');
  }
  res.sendFile(path.join(__dirname, 'public', 'love.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

const ADMIN_SESSION_MAX_AGE_MS = 30 * 60 * 1000;

app.post('/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password === config.ADMIN_PASSWORD) {
    res.cookie('admin_auth', '1', { httpOnly: true, maxAge: ADMIN_SESSION_MAX_AGE_MS });
    return res.json({ ok: true });
  }
  res.status(401).json({ ok: false });
});

app.post('/admin/logout', (req, res) => {
  res.clearCookie('admin_auth');
  res.json({ ok: true });
});

function requireAdmin(req, res, next) {
  if (req.cookies?.admin_auth === '1') return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

app.get('/api/analytics', requireAdmin, (req, res) => {
  res.json({
    hasClickedYes: state.hasClickedYes,
    noButtonHoverCount: state.noButtonHoverCount,
    pageLoadTime: state.pageLoadTime,
    timeSpentSeconds: state.timeSpentSeconds,
    chatOpened: state.chatOpened,
    isTyping: state.isTyping,
    chatMessages: state.chatMessages,
    sessionEvents: state.sessionEvents,
    lastTypingAt: state.lastTypingAt,
    typingSessionsCount: state.typingSessionsCount,
    typingDurationTotalMs: state.typingDurationTotalMs,
  });
});

app.post('/api/admin/reset', requireAdmin, (req, res) => {
  state.hasClickedYes = false;
  state.noButtonHoverCount = 0;
  state.pageLoadTime = null;
  state.timeSpentSeconds = 0;
  state.chatOpened = false;
  state.isTyping = false;
  state.chatMessages = [];
  state.sessionEvents = [];
  state.lastTypingAt = null;
  state.typingSessionsCount = 0;
  state.typingDurationTotalMs = 0;
  state.typingStartedAt = null;
  res.json({ ok: true });
});

app.get('/api/config', (req, res) => {
  res.json({
    landing: config.LANDING,
    lovePage: config.LOVE_PAGE,
    colors: config.COLORS,
  });
});

app.post('/api/yes', (req, res) => {
  state.hasClickedYes = true;
  if (!state.pageLoadTime) state.pageLoadTime = new Date().toISOString();
  res.cookie(YES_COOKIE, '1', { maxAge: COOKIE_MAX_AGE, httpOnly: false });
  res.json({ ok: true });
});

io.on('connection', (socket) => {
  socket.on('request_chat_history', () => {
    socket.emit('chat_history', state.chatMessages);
  });

  socket.on('page_load', () => {
    if (!state.pageLoadTime) state.pageLoadTime = new Date().toISOString();
    state.sessionEvents.push({ type: 'page_load', timestamp: new Date().toISOString() });
    broadcastToAdmin('analytics', state);
  });

  socket.on('no_hover', () => {
    state.noButtonHoverCount += 1;
    state.sessionEvents.push({ type: 'no_hover', timestamp: new Date().toISOString() });
    broadcastToAdmin('analytics', state);
  });

  socket.on('yes_clicked', () => {
    state.hasClickedYes = true;
    if (!state.pageLoadTime) state.pageLoadTime = new Date().toISOString();
    state.sessionEvents.push({ type: 'yes_clicked', timestamp: new Date().toISOString() });
    broadcastToAdmin('analytics', state);
  });

  socket.on('time_update', (seconds) => {
    state.timeSpentSeconds = Math.max(state.timeSpentSeconds, seconds);
    broadcastToAdmin('analytics', state);
  });

  socket.on('chat_opened', () => {
    state.chatOpened = true;
    state.sessionEvents.push({ type: 'chat_opened', timestamp: new Date().toISOString() });
    broadcastToAdmin('analytics', state);
  });

  socket.on('typing_start', () => {
    state.isTyping = true;
    state.typingStartedAt = state.typingStartedAt || Date.now();
    state.lastTypingAt = new Date().toISOString();
    socket.broadcast.emit('user_typing', true);
    broadcastToAdmin('analytics', state);
  });

  socket.on('typing_stop', () => {
    if (state.typingStartedAt) {
      state.typingDurationTotalMs += Date.now() - state.typingStartedAt;
      state.typingSessionsCount += 1;
      state.typingStartedAt = null;
    }
    state.lastTypingAt = new Date().toISOString();
    state.isTyping = false;
    socket.broadcast.emit('user_typing', false);
    broadcastToAdmin('analytics', state);
  });

  socket.on('chat_message', (payload) => {
    const isAdmin = socket.rooms && socket.rooms.has('admin');
    const msg = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      text: (payload && payload.text) ? String(payload.text).slice(0, 1000) : '',
      timestamp: new Date().toISOString(),
      from: isAdmin ? 'admin' : 'visitor',
    };
    state.chatMessages.push(msg);
    state.sessionEvents.push({ type: 'message_sent', from: msg.from, timestamp: msg.timestamp });
    io.emit('chat_message', msg);
    broadcastToAdmin('analytics', state);
  });

  socket.on('disconnect', () => {
    if (state.typingStartedAt) {
      state.typingDurationTotalMs += Date.now() - state.typingStartedAt;
      state.typingSessionsCount += 1;
      state.typingStartedAt = null;
    }
    state.isTyping = false;
    socket.broadcast.emit('user_typing', false);
    broadcastToAdmin('analytics', state);
  });

  socket.on('admin_auth', (token) => {
    if (token === config.ADMIN_PASSWORD) {
      socket.join('admin');
      socket.emit('analytics', state);
    }
  });
});

function broadcastToAdmin(event, data) {
  io.to('admin').emit(event, data);
}

const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', () => {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`Valentine running at http://localhost:${PORT} (Admin: /admin)`);
  }
});