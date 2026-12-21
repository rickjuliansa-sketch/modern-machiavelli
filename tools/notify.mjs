// Sends a push alert to every reader who turned alerts on, once per new briefing.
// Run by .github/workflows/notify.yml. FORCE=1 sends a test alert for the latest paper.
import fs from 'node:fs';
import admin from 'firebase-admin';

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log('Firebase is not set up yet, so no alerts are sent.'); process.exit(0); }
const force = !!process.env.FORCE;
const ams = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
const yesterday = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(Date.now() - 864e5));

const papers = JSON.parse(fs.readFileSync('papers.json', 'utf8')).sort((a, b) => b.date.localeCompare(a.date));
const p = papers[0];
if (!p) { console.log('No papers.'); process.exit(0); }
if (!force && p.date !== ams && p.date !== yesterday) { console.log(`Latest paper is ${p.date}, not new (today ${ams}).`); process.exit(0); }

admin.initializeApp({credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const db = admin.firestore();
const meta = db.doc('meta/alerts');
const sent = ((await meta.get()).data() || {}).sent || [];
if (!force && sent.includes(p.id)) { console.log('Already announced', p.id); process.exit(0); }

const snap = await db.collection('push').get();
const tokens = snap.docs.map(d => d.data().token).filter(Boolean);
console.log(tokens.length, 'readers with alerts on');
const title = p.title.replace(/[*_]/g, '').split(':')[0];
let ok = 0;
for (let i = 0; i < tokens.length; i += 500) {
  const res = await admin.messaging().sendEachForMulticast({tokens: tokens.slice(i, i + 500), data: {title: (force ? 'Test: ' : 'New briefing: ') + title, body: (p.summary?.bluf || '').slice(0, 140), url: '../#p-' + p.id}});
  ok += res.successCount;
  for (const [k, r] of res.responses.entries()) {
    if (!r.success) {
      console.log('failed:', r.error?.code);
      if (/registration-token-not-registered|invalid-registration-token/.test(r.error?.code || '')) {
        const q = await db.collection('push').where('token', '==', tokens[i + k]).get();
        await Promise.all(q.docs.map(d => d.ref.delete()));
      }
    }
  }
}
console.log('sent', ok, 'of', tokens.length);
if (!force) await meta.set({sent: [...sent, p.id].slice(-50)}, {merge: true});
