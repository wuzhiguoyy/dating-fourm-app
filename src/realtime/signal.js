import { reactive } from 'vue';
import { store, toast } from '../store/index.js';
import { localChat } from '../store/chat.js';
import { refreshAccess } from '../api/http.js';
import { API_BASE } from '../api/config.js';
import { friendlyErrorMessage } from '../utils/errors.js';
import { playMessageReceived } from './audio.js';

export const signalState = reactive({ connected: false, connecting: false, lastError: '' });
let task = null;
let connecting = false;
let manualClose = false;
let retryTimer = null;
let pingTimer = null;
let connectTimer = null;
let retryCount = 0;
const pending = new Map();
const listeners = new Map();

function uuid() {
  return 'sig-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
}

function emit(type, payload) {
  const handlers = listeners.get(type);
  if (handlers) [...handlers].forEach(fn => { try { fn(payload); } catch (_) {} });
}

export function on(type, handler) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(handler);
  return () => { const handlers = listeners.get(type); if (handlers) handlers.delete(handler); };
}

function socketRoot() {
  let root = '';
  // #ifdef H5
  root = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  // #endif
  // #ifdef APP-PLUS
  root = API_BASE.replace(/^http/, 'ws');
  // #endif
  // #ifdef MP-WEIXIN
  root = API_BASE.replace(/^http/, 'ws');
  // #endif
  return root;
}

function stopPing() {
  if (pingTimer) clearInterval(pingTimer);
  pingTimer = null;
}

function clearConnectTimer() {
  if (connectTimer) clearTimeout(connectTimer);
  connectTimer = null;
}

function startPing() {
  stopPing();
  const ping = () => sendFrame({ type: 'PING' }, true);
  ping();
  pingTimer = setInterval(ping, 25000);
}

function scheduleReconnect() {
  if (manualClose || !store.token) return;
  if (retryTimer) clearTimeout(retryTimer);
  const delay = Math.min(15000, 1500 * (retryCount + 1));
  retryCount += 1;
  retryTimer = setTimeout(async () => {
    retryTimer = null;
    if (manualClose || !store.token) return;
    try { await refreshAccess(); } catch (_) {}
    if (!manualClose && store.token) connect();
  }, delay);
}

function closeTask() {
  if (!task) return;
  const current = task;
  task = null;
  try { current.close({ code: 1000, reason: 'logout' }); } catch (_) {}
}

export function connect() {
  if (!store.token) return;
  if (task && (connecting || signalState.connected)) return;
  if (connecting) return;
  manualClose = false;
  if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
  connecting = true;
  signalState.connecting = true;
  const root = socketRoot();
  if (!root) { connecting = false; signalState.connecting = false; return; }
  let socket;
  try {
    const options = { url: root + '/ws?token=' + encodeURIComponent(store.token), complete() {} };
    // #ifdef APP-PLUS
    // 原生 WebSocket 可能不带 Origin / 带非白名单 Origin，显式提供合法来源。
    options.header = { Origin: API_BASE.replace(/\/+$/, '') };
    // #endif
    socket = uni.connectSocket(options);
  } catch (_) { socket = null; }
  if (!socket) {
    connecting = false; signalState.connecting = false; signalState.lastError = '网络开小差了';
    scheduleReconnect();
    return;
  }
  task = socket;
  // 若 DNS/网络不可用，个别端可能只触发 onError 而不触发 onClose；
  // 用超时兜底，确保解析恢复后能自动重建连接，不用重启 App。
  connectTimer = setTimeout(() => {
    if (task === socket && !signalState.connected) {
      clearConnectTimer();
      task = null; connecting = false; signalState.connecting = false;
      try { socket.close({ code: 1000, reason: 'connect timeout' }); } catch (_) {}
      scheduleReconnect();
    }
  }, 12000);
  socket.onOpen(() => {
    if (task !== socket) return;
    clearConnectTimer();
    connecting = false; retryCount = 0;
    signalState.connected = true; signalState.connecting = false; signalState.lastError = '';
    startPing();
  });
  socket.onMessage(event => {
    if (task !== socket) return;
    let frame;
    try { frame = JSON.parse(event.data); } catch (_) { return; }
    handleFrame(frame);
  });
  socket.onError(() => { if (task === socket) signalState.lastError = '网络开小差了'; });
  socket.onClose(() => {
    if (task !== socket) return;
    clearConnectTimer();
    task = null; connecting = false;
    signalState.connected = false; signalState.connecting = false;
    stopPing();
    if (!manualClose) scheduleReconnect();
  });
}

export function disconnect() {
  manualClose = true;
  retryCount = 0;
  if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
  stopPing();
  clearConnectTimer();
  closeTask();
  connecting = false;
  signalState.connected = false; signalState.connecting = false;
  pending.clear();
}

export function sendFrame(frame, silent = false) {
  if (!task || !signalState.connected) {
    if (!silent) toast('网络开小差了，请稍后再试');
    return false;
  }
  const payload = JSON.stringify({ requestId: frame.requestId || uuid(), timestamp: Date.now(), ...frame });
  task.send({
    data: payload,
    fail: () => { if (!silent) toast('网络开小差了，请稍后再试'); }
  });
  return true;
}

export function sendChat(peerId, peer, text, images = [], fixedId = '') {
  if (!task || !signalState.connected) { toast('网络开小差了，请稍后再试'); return false; }
  const content = String(text || '').trim();
  const safeImages = Array.isArray(images) ? images : [];
  if (!content && !safeImages.length) return false;
  const requestId = fixedId || uuid();
  pending.set(requestId, { peerId: String(peerId) });
  localChat.addOutgoing(peerId, peer, content, requestId, { status: 'sending', clientMessageId: requestId, images: safeImages });
  const data = { content, clientMessageId: requestId };
  if (safeImages.length) data.imageMediaIds = safeImages.map(image => image.mediaId).filter(Boolean);
  const frame = { type: 'CHAT_SEND', requestId, to: String(peerId), data };
  const ok = sendFrame(frame);
  if (!ok) {
    pending.delete(requestId);
    localChat.patchByClientId(peerId, requestId, { status: 'failed' });
  }
  emit('chat');
  return true;
}

function handleFrame(frame) {
  if (!frame || !frame.type) return;
  switch (frame.type) {
    case 'CHAT_SENT': {
      const peerId = peerIdAt(frame.requestId);
      pending.delete(frame.requestId);
      if (peerId) localChat.patchByClientId(peerId, frame.requestId, { status: 'sent' });
      emit('chat');
      break;
    }
    case 'CHAT_DELIVERED': {
      const peerId = String(frame.data?.senderId || frame.from || '');
      const cid = frame.data?.clientMessageId;
      if (cid) {
        let message = peerId ? localChat.patchByClientId(peerId, cid, { status: 'delivered' }) : null;
        if (!message) localChat.patchByClientIdAnyPeer(cid, { status: 'delivered' });
      }
      emit('chat');
      break;
    }
    case 'CHAT_READ': {
      const peerId = String(frame.data?.senderId || frame.from || '');
      const ids = Array.isArray(frame.data?.clientMessageIds) ? frame.data.clientMessageIds : [];
      for (const id of ids) {
        let message = peerId ? localChat.patchByClientId(peerId, id, { status: 'read' }) : null;
        if (!message) localChat.patchByClientIdAnyPeer(id, { status: 'read' });
      }
      emit('chat');
      break;
    }
    case 'CHAT_MESSAGE': {
      const data = frame.data || {};
      const peerId = String(data.senderId || frame.from || '');
      const cid = data.clientMessageId || uuid();
      if (!peerId) break;
      localChat.addIncoming(peerId, data.senderName || '同频的人', data.content || '',
        cid, frame.timestamp ? new Date(frame.timestamp).toISOString() : undefined, Array.isArray(data.images) ? data.images : []);
      sendFrame({ type: 'CHAT_DELIVERED', to: peerId, data: { clientMessageId: cid } }, true);
      playMessageReceived();
      emit('chat');
      break;
    }
    case 'CHAT_RECALL': {
      const data = frame.data || {};
      const cid = data.clientMessageId;
      if (!cid) break;
      const myId = String(store.user?.userId || '');
      const senderId = String(data.senderId || '');
      const fromMe = senderId ? senderId === myId : String(frame.from) === myId;
      const peerId = fromMe ? String(data.peerId || '') : (senderId || String(frame.from || ''));
      const patch = { recalled: true, text: '' };
      let message = peerId ? localChat.patchByClientId(peerId, cid, patch) : null;
      if (!message) localChat.patchByClientIdAnyPeer(cid, patch);
      emit('chat');
      break;
    }
    case 'ERROR': {
      const message = friendlyErrorMessage(frame.data?.message, '消息发送失败，请稍后再试');
      if (frame.requestId && pending.has(frame.requestId)) {
        const info = pending.get(frame.requestId);
        pending.delete(frame.requestId);
        localChat.patchByClientId(info.peerId, frame.requestId, { status: 'failed' });
        emit('chat');
      }
      toast(message);
      emit('ERROR', frame);
      break;
    }
    default: emit(frame.type, frame); break;
  }
}

function peerIdAt(requestId) {
  return pending.get(requestId)?.peerId || '';
}

export const signal = { state: signalState, connect, disconnect, sendChat, sendFrame, on };
