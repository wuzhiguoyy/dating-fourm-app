import { store } from './index.js';

const PREFIX = 'soulmdo:chat:messages:';

function ownerId() {
  const id = store.user?.userId;
  return id == null ? '' : String(id);
}

function storageKey() {
  const id = ownerId();
  return id ? PREFIX + id : '';
}

function read() {
  if (!ownerId()) return [];
  try {
    const value = uni.getStorageSync(storageKey());
    return Array.isArray(value) ? value : [];
  } catch (_) { return []; }
}

function write(messages) {
  if (ownerId()) uni.setStorageSync(storageKey(), messages);
}

function newId() {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso() {
  return new Date().toISOString();
}

export function listMessages(peerId) {
  return read().filter(m => String(m.peerId) === String(peerId))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

export function listConversations() {
  const latest = new Map();
  const unread = new Map();
  for (const message of read()) {
    const peerId = String(message.peerId);
    if (!latest.has(peerId) || String(message.createdAt) > String(latest.get(peerId).createdAt)) latest.set(peerId, message);
    if (message.direction === 'in' && !message.read && !message.recalled) unread.set(peerId, (unread.get(peerId) || 0) + 1);
  }
  return [...latest.values()].map(message => ({
    ...message,
    unread: unread.get(String(message.peerId)) || 0,
    preview: message.recalled ? '消息已撤回' : (message.text || (message.type === 'IMAGE' ? '[图片]' : ''))
  })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function addOutgoing(peerId, peer, text, id, options = {}) {
  const clientMessageId = options.clientMessageId || id || newId();
  const images = Array.isArray(options.images) ? options.images.map(image => ({ ...image })) : [];
  const message = {
    id: id || clientMessageId, clientMessageId,
    ownerUserId: ownerId(), peerId: String(peerId),
    peerName: peer?.nickname || '同频的人', peerAvatar: peer?.avatarUrl || null,
    text: text || '', direction: 'out', type: images.length ? 'IMAGE' : 'TEXT',
    createdAt: options.createdAt || nowIso(), recalled: false, images,
    status: options.status || 'sent', read: false
  };
  const all = read();
  const index = all.findIndex(m => m.id === message.id);
  if (index >= 0) all[index] = message; else all.push(message);
  write(all);
  return message;
}

export function addIncoming(peerId, senderName, text, clientMessageId, createdAt, images = []) {
  const cid = clientMessageId || newId();
  const id = 'in-' + cid;
  const all = read();
  const existing = all.find(m => m.id === id);
  if (existing) return existing;
  const safeImages = Array.isArray(images) ? images.map(image => ({ ...image })) : [];
  const message = {
    id, clientMessageId: cid, ownerUserId: ownerId(), peerId: String(peerId),
    peerName: senderName || '同频的人', peerAvatar: null,
    text: text || '', direction: 'in', type: safeImages.length ? 'IMAGE' : 'TEXT', images: safeImages,
    createdAt: createdAt || nowIso(), recalled: false, read: false, status: 'sent'
  };
  all.push(message);
  write(all);
  return message;
}

export function patchByClientId(peerId, clientMessageId, patch) {
  const all = read();
  const index = all.findIndex(m => String(m.peerId) === String(peerId)
    && (m.clientMessageId === clientMessageId || m.id === clientMessageId || m.id === 'in-' + clientMessageId));
  if (index < 0) return null;
  all[index] = { ...all[index], ...patch };
  write(all);
  return all[index];
}

export function patchByClientIdAnyPeer(clientMessageId, patch) {
  const all = read();
  const index = all.findIndex(m => m.clientMessageId === clientMessageId
    || m.id === clientMessageId || m.id === 'in-' + clientMessageId);
  if (index < 0) return null;
  all[index] = { ...all[index], ...patch };
  write(all);
  return all[index];
}

export function markPeerRead(peerId) {
  const all = read();
  let changed = false;
  for (let i = 0; i < all.length; i += 1) {
    if (String(all[i].peerId) === String(peerId) && all[i].direction === 'in' && !all[i].read) {
      all[i] = { ...all[i], read: true };
      changed = true;
    }
  }
  if (changed) write(all);
  return changed;
}

/**
 * 按 clientMessageId 将服务端持久化消息并入本地消息。
 * 发送方 id = clientMessageId，接收方 id = in- + clientMessageId。
 */
export function mergeServerMessages(peerId, peer, items) {
  if (!Array.isArray(items) || !items.length) return [];
  const all = read();
  const byId = new Map(all.map(message => [message.id, message]));
  const merged = [];
  for (const item of items) {
    const cid = String(item.clientMessageId || '');
    if (!cid) continue;
    const fromMe = String(item.senderId) === ownerId();
    const id = fromMe ? cid : 'in-' + cid;
    const existing = byId.get(id);
    const recalled = Boolean(item.recalledAt);
    const images = recalled ? [] : (Array.isArray(item.images) ? item.images : []).map(image => {
      const old = (existing?.images || []).find(prev => String(prev.mediaId) === String(image.mediaId));
      return old?.src ? { ...old, ...image, src: old.src } : { ...image };
    });
    let status = existing?.status || 'sent';
    if (fromMe) {
      if (item.readAt) status = 'read';
      else if (item.deliveredAt) status = 'delivered';
      else status = 'sent';
    }
    const message = {
      ...(existing || {}),
      id, clientMessageId: cid, ownerUserId: ownerId(), peerId: String(peerId),
      peerName: fromMe
        ? (peer?.nickname || existing?.peerName || '同频的人')
        : (item.senderName || existing?.peerName || '同频的人'),
      peerAvatar: existing?.peerAvatar || (fromMe ? (peer?.avatarUrl || null) : null),
      text: recalled ? '' : (item.content || ''),
      type: images.length ? 'IMAGE' : 'TEXT',
      direction: fromMe ? 'out' : 'in',
      createdAt: item.createdAt ? new Date(Number(item.createdAt)).toISOString() : (existing?.createdAt || nowIso()),
      images, recalled, status,
      read: fromMe ? Boolean(existing?.read) : (Boolean(item.readAt) || Boolean(existing?.read))
    };
    byId.set(id, message);
    merged.push(message);
  }
  write([...byId.values()]);
  return merged;
}

export const localChat = { listMessages, listConversations, addOutgoing, addIncoming, patchByClientId, patchByClientIdAnyPeer, markPeerRead, mergeServerMessages };
