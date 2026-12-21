// Online settings. Leave firebase as null for the offline test version: the app then works fully,
// except the friends leaderboard and the 8:00 alerts, which need the free Firebase backend.
// After creating the Firebase project (see README, "Turn on alerts and the leaderboard"), paste its web config here:
// window.MM_CONFIG = { firebase: { apiKey: '...', authDomain: '...', projectId: '...', messagingSenderId: '...', appId: '...' }, vapidKey: '...' };
window.MM_CONFIG = { firebase: null, vapidKey: null, sdk: '13.4.0' };
