// Online settings for the free Firebase backend (friends leaderboard and 8:00 alerts).
// These web keys are public by design; access is controlled by the Firestore rules (see README).
window.MM_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyCUy5deDhmbmp-EAMKkz45l682g8nz7gmM',
    authDomain: 'modern-machiavelli.firebaseapp.com',
    projectId: 'modern-machiavelli',
    storageBucket: 'modern-machiavelli.firebasestorage.app',
    messagingSenderId: '164603972257',
    appId: '1:164603972257:web:d9393a60037af9de893ee0'
  },
  vapidKey: null,   // Web Push key from Firebase > Project settings > Cloud Messaging (needed for alerts)
  sdk: '13.4.0'
};
