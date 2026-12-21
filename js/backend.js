// Optional online backend (Firebase, free Spark plan). Does nothing while MM_CONFIG.firebase is null.
// Provides: ready, init(), saveProfile(name, calls), leaderboard(), enablePush(), disablePush().
// Data kept: a random anonymous id, the display name the reader typed, their forecast calls, and a push token if they turn alerts on.
window.MMBackend = {
  ready: false,
  async init() {
    const cfg = window.MM_CONFIG || {};
    if (!cfg.firebase || location.protocol !== 'https:') return;
    const v = cfg.sdk, base = `https://www.gstatic.com/firebasejs/${v}/`;
    const [{initializeApp}, auth, fs] = await Promise.all([
      import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
    this._app = initializeApp(cfg.firebase);
    this._auth = auth.getAuth(this._app);
    await auth.signInAnonymously(this._auth);
    this._fs = fs; this._db = fs.getFirestore(this._app);
    this._base = base; this._cfg = cfg;
    this.ready = true;
  },
  _me() { return this._fs.doc(this._db, 'players', this._auth.currentUser.uid); },
  async saveProfile(name, calls) {
    if (!this.ready) return;
    await this._fs.setDoc(this._me(), {name: String(name || '').slice(0, 30), calls, at: Date.now()}, {merge: true});
  },
  async leaderboard() {
    const snap = await this._fs.getDocs(this._fs.query(this._fs.collection(this._db, 'players'), this._fs.limit(200)));
    return snap.docs.map(d => d.data());
  },
  async enablePush() {
    if (!this.ready) throw new Error('offline');
    const m = await import(this._base + 'firebase-messaging.js');
    const reg = await navigator.serviceWorker.register('firebase-messaging-sw.js', {scope: './fcm/'});
    const token = await m.getToken(m.getMessaging(this._app), {vapidKey: this._cfg.vapidKey, serviceWorkerRegistration: reg});
    await this._fs.setDoc(this._fs.doc(this._db, 'push', this._auth.currentUser.uid), {token, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, at: Date.now()});
  },
  async disablePush() {
    if (!this.ready) return;
    await this._fs.deleteDoc(this._fs.doc(this._db, 'push', this._auth.currentUser.uid));
  }
};
