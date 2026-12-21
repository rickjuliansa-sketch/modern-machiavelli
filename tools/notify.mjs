// Sends a push alert to every reader who turned alerts on, when today's briefing is out.
// Run by .github/workflows/notify.yml. Untested until the Firebase project exists.
import fs from 'node:fs';
import admin from 'firebase-admin';

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log('Firebase is not set up yet, so no alerts are sent.'); process.exit(0); }
const now = new Date();
const ams = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'}).formatToParts(now);
const part = t => ams.find(p => p.type === t).value;
const today = `${part('year')}-${part('month')}-${part('day')}`;
if (!process.env.FORCE && part('hour') !== '08') { console.log('Not 08:00 in Amsterdam, skipping.'); process.exit(0); }

const papers = JSON.parse(fs.readFileSync('papers.json', 'utf8'));
const p = papers.find(x => x.date === today) || (process.env.FORCE ? papers.sort((a, b) => b.date.localeCompare(a.date))[0] : null);
if (!p) { console.log('No briefing dated', today); process.exit(0); }

admin.initializeApp({credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const db = admin.firestore();
const snap = await db.collection('push').get();
const tokens = snap.docs.map(d => d.data().token).filter(Boolean);
console.log(tokens.length, 'readers with alerts on');
const title = p.title.replace(/[*_]/g, '').split(':')[0];
for (let i = 0; i < tokens.length; i += 500) {
  const res = await admin.messaging().sendEachForMulticast({tokens: tokens.slice(i, i + 500), data: {title: 'New briefing: ' + title, body: (p.summary?.bluf || '').slice(0, 140), url: '../#p-' + p.id}});
  res.responses.forEach((r, k) => { if (!r.success && /not-registered|invalid-argument/.test(r.error?.code || '')) db.collection('push').where('token', '==', tokens[i + k]).get().then(q => q.forEach(d => d.ref.delete())); });
  console.log('sent', res.successCount, 'failed', res.failureCount);
}
