/**
 * Valentine Proposal - Customizable configuration
 * Edit text, colors, and messages here for a personal touch.
 */

module.exports = {
  // Admin dashboard password (change in production!)
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Air.Prashant',

  // Landing page
  LANDING: {
    question: 'Will you be my Valentine? 💌',
    yesButton: 'Yes',
    noButtonMessages: [
      'No',
      'Are you sure?',
      'Oops 😅',
      'Try again!',
      'This button is shy 🙈',
      'Maybe later?',
      'Nope nope nope',
      'Run away! 🏃',
      'So close...',
      'Almost had it!',
    ],
  },

  // Love page - edit this message to pour your heart out
  LOVE_PAGE: {
    headline: 'You said yes! 💕',
    message: `I'm so happy you're here. You make every day brighter, and I can't imagine my life without you. This is just the beginning of our story together.

Thank you for being you. I love you.`,
    chatUnlockDelayMs: 3000, // Chat section unlocks after this many ms
  },

  // Colors (pastel theme - customize as you like)
  COLORS: {
    background: '#fff5f7',
    backgroundAlt: '#ffe4ec',
    primary: '#e91e63',
    primaryLight: '#f8bbd9',
    text: '#4a1942',
    textMuted: '#8b5a7a',
    yesButton: '#c2185b',
    noButton: '#b0bec5',
    heart: '#ff4081',
  },
};
