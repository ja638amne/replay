// Buyer <-> seller chat, one conversation per (listing, buyer). Clients poll; all access goes through here.
const { db } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { toMillis } = require('../lib/util');
const { notify } = require('../services/notificationService');

async function displayName(uid) {
  const d = await db.collection('users').doc(uid).get();
  return d.exists ? (d.data().displayName || d.data().username || 'User') : 'User';
}

function publicConvo(id, c, uid) {
  const otherIsSeller = c.buyerId === uid;
  return {
    id, listingId: c.listingId, listingTitle: c.listingTitle, listingImage: c.listingImage || null,
    otherName: otherIsSeller ? c.sellerName : c.buyerName,
    role: otherIsSeller ? 'buyer' : 'seller', // the current user's role in this conversation
    lastMessage: c.lastMessage || '', lastMessageAt: c.lastMessageAt || null, lastSenderId: c.lastSenderId || null,
    unread: c.unread?.[uid] || 0,
  };
}

async function addMessage(convoRef, convo, senderId, text) {
  const recipient = convo.buyerId === senderId ? convo.sellerId : convo.buyerId;
  const wasUnread = (convo.unread?.[recipient] || 0) > 0;
  const msgRef = convoRef.collection('messages').doc();
  const batch = db.batch();
  batch.set(msgRef, { senderId, body: text, createdAt: FieldValue.serverTimestamp() });
  batch.set(convoRef, {
    lastMessage: text.slice(0, 140), lastMessageAt: FieldValue.serverTimestamp(), lastSenderId: senderId,
    unread: { [recipient]: FieldValue.increment(1), [senderId]: 0 },
  }, { merge: true });
  await batch.commit();
  // One notification per unread streak, not per message.
  if (!wasUnread) {
    await notify(recipient, {
      type: 'message', title: `New message about ${convo.listingTitle}`, body: text.slice(0, 120), link: `/messages/${convoRef.id}`,
    });
  }
  return msgRef.id;
}

/** GET /api/conversations */
async function listMine(req, res) {
  try {
    const snap = await db.collection('conversations').where('participants', 'array-contains', req.user.uid).get();
    const data = snap.docs.map(d => publicConvo(d.id, d.data(), req.user.uid))
      .sort((a, b) => toMillis(b.lastMessageAt) - toMillis(a.lastMessageAt));
    res.json({ data });
  } catch (err) {
    console.error('[conversations.listMine]', err.message);
    res.status(500).json({ error: 'Failed to load messages' });
  }
}

/** POST /api/conversations { listingId, body } — buyer contacts seller (creates or reuses the thread). */
async function start(req, res) {
  try {
    const { listingId, body } = req.body;
    const listingDoc = await db.collection('listings').doc(listingId).get();
    if (!listingDoc.exists || listingDoc.data().status === 'removed') return res.status(404).json({ error: 'Listing not found' });
    const listing = listingDoc.data();
    if (listing.sellerId === req.user.uid) return res.status(400).json({ error: 'You cannot message yourself about your own listing.' });

    const convoRef = db.collection('conversations').doc(`${listingId}_${req.user.uid}`);
    let snap = await convoRef.get();
    if (!snap.exists) {
      const [buyerName, sellerName] = await Promise.all([displayName(req.user.uid), displayName(listing.sellerId)]);
      await convoRef.set({
        listingId, listingTitle: listing.title, listingImage: listing.imageUrls?.[0] || null,
        buyerId: req.user.uid, sellerId: listing.sellerId, buyerName, sellerName,
        participants: [req.user.uid, listing.sellerId], unread: {},
        createdAt: FieldValue.serverTimestamp(),
      });
      snap = await convoRef.get();
    }
    await addMessage(convoRef, snap.data(), req.user.uid, body);
    res.status(201).json({ data: { id: convoRef.id } });
  } catch (err) {
    console.error('[conversations.start]', err.message);
    res.status(500).json({ error: 'Failed to send message' });
  }
}

async function loadOwned(req, res) {
  const ref = db.collection('conversations').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || !snap.data().participants.includes(req.user.uid)) {
    res.status(404).json({ error: 'Conversation not found' });
    return null;
  }
  return { ref, convo: snap.data() };
}

/** GET /api/conversations/:id/messages — also marks the thread as read. */
async function getMessages(req, res) {
  try {
    const owned = await loadOwned(req, res); if (!owned) return;
    const msgs = await owned.ref.collection('messages').orderBy('createdAt', 'asc').limitToLast(200).get();
    if (owned.convo.unread?.[req.user.uid]) await owned.ref.set({ unread: { [req.user.uid]: 0 } }, { merge: true });
    res.json({
      conversation: publicConvo(owned.ref.id, owned.convo, req.user.uid),
      data: msgs.docs.map(d => ({ id: d.id, mine: d.data().senderId === req.user.uid, body: d.data().body, createdAt: d.data().createdAt })),
    });
  } catch (err) {
    console.error('[conversations.getMessages]', err.message);
    res.status(500).json({ error: 'Failed to load messages' });
  }
}

/** POST /api/conversations/:id/messages { body } */
async function sendMessage(req, res) {
  try {
    const owned = await loadOwned(req, res); if (!owned) return;
    const id = await addMessage(owned.ref, owned.convo, req.user.uid, req.body.body);
    res.status(201).json({ data: { id } });
  } catch (err) {
    console.error('[conversations.sendMessage]', err.message);
    res.status(500).json({ error: 'Failed to send message' });
  }
}

module.exports = { listMine, start, getMessages, sendMessage };
