import { reactive, watch } from 'vue';
import { store, toast } from '../store/index.js';
import { api } from '../api/index.js';
import { signalState, on, sendFrame, connect } from './signal.js';
import { friendlyErrorMessage } from '../utils/errors.js';
import { startIncomingRing, startRingback, stopCallAudio, playConnectedCue } from './audio.js';

const CALL_STATES = new Set(['calling', 'ringing', 'connecting', 'active']);

export const callState = reactive({
  status: 'idle', callId: null, peerId: null, peerName: '',
  muted: false, remoteMuted: false, audioBlocked: false, connectionState: 'new', iceServerCount: 0, startedAt: null, error: ''
});

let pc = null;
let localStream = null;
let pendingCandidates = [];
let remoteDescriptionSet = false;
let ringTimer = null;
let audioEl = null;
let connectedCuePlayed = false;

function uuid() { return 'call-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12); }
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function waitConnected() {
  if (signalState.connected) return true;
  connect();
  for (let i = 0; i < 40; i += 1) {
    await sleep(100);
    if (signalState.connected) return true;
  }
  return false;
}

function clearRingTimer() { if (ringTimer) clearTimeout(ringTimer); ringTimer = null; }

function cleanup() {
  clearRingTimer();
  stopCallAudio();
  connectedCuePlayed = false;
  pendingCandidates = [];
  remoteDescriptionSet = false;
  if (pc) {
    try { pc.onicecandidate = null; pc.ontrack = null; pc.onconnectionstatechange = null; pc.close(); } catch (_) {}
    pc = null;
  }
  if (localStream) {
    localStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
    localStream = null;
  }
  if (audioEl) {
    try { audioEl.srcObject = null; audioEl.remove && audioEl.remove(); } catch (_) {}
    audioEl = null;
  }
}

function resetState() {
  Object.assign(callState, {
    status: 'idle', callId: null, peerId: null, peerName: '', muted: false, remoteMuted: false,
    audioBlocked: false, connectionState: 'new', iceServerCount: 0, startedAt: null, error: ''
  });
}

function finish(message, error = '') {
  cleanup();
  resetState();
  callState.error = error;
  if (message) toast(message);
}

function fail(message) {
  const text = friendlyErrorMessage(message, '语音通话未能接通，请稍后重试');
  finish(text, text);
}

async function playRemoteAudio() {
  if (!audioEl) return false;
  audioEl.muted = false;
  try {
    const played = audioEl.play();
    if (played && typeof played.then === 'function') await played;
    callState.audioBlocked = false;
    return true;
  } catch (_) {
    // Android WebView 默认 mediaPlaybackRequiresUserGesture=true。
    // 主叫是收到 CALL_ACCEPT 后自动进入通话，页面没有“接听”这次用户手势，
    // play() 会被拒绝；标记后在通话页让用户点击一次即可恢复声音。
    callState.audioBlocked = true;
    return false;
  }
}

function attachRemoteAudio(stream) {
  if (typeof document === 'undefined') return;
  if (!audioEl) {
    audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.playsInline = true;
    audioEl.style.display = 'none';
    document.body.appendChild(audioEl);
  }
  audioEl.srcObject = stream;
  playRemoteAudio();
}

function setupPeerConnection(config) {
  if (typeof RTCPeerConnection !== 'function') throw new Error('当前设备不支持语音通话');
  const iceServers = (config?.iceServers || []).map(server => {
    const entry = { urls: server.urls };
    if (server.username) entry.username = server.username;
    if (server.credential) entry.credential = server.credential;
    return entry;
  });
  if (!iceServers.length) iceServers.push({ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] });
  callState.iceServerCount = iceServers.length;
  pc = new RTCPeerConnection({ iceServers });
  pc.onicecandidate = event => {
    if (!event.candidate || !callState.callId) return;
    sendFrame({ type: 'CALL_ICE', callId: callState.callId, data: { candidate: event.candidate.toJSON() } }, true);
  };
  pc.ontrack = event => attachRemoteAudio(event.streams[0] || new MediaStream([event.track]));
  pc.onconnectionstatechange = () => {
    if (!pc) return;
    callState.connectionState = pc.connectionState;
    if (pc.connectionState === 'connected') {
      clearRingTimer();
      stopCallAudio();
      callState.status = 'active';
      if (!connectedCuePlayed) {
        connectedCuePlayed = true;
        playConnectedCue();
      }
      if (!callState.startedAt) callState.startedAt = Date.now();
    } else if (pc.connectionState === 'failed' && CALL_STATES.has(callState.status)) {
      if (callState.callId) sendFrame({ type: 'CALL_HANGUP', callId: callState.callId }, true);
      fail('语音连接失败，通话已结束');
    }
  };
}

async function requestMicPermission() {
  // #ifdef APP-PLUS
  try {
    await new Promise((resolve, reject) => {
      if (!plus?.android?.requestPermissions) { resolve(); return; }
      plus.android.requestPermissions(['android.permission.RECORD_AUDIO'], result => {
        if ((result.granted || []).includes('android.permission.RECORD_AUDIO')) resolve();
        else reject(new Error('麦克风权限被拒绝，无法通话'));
      }, () => reject(new Error('麦克风权限被拒绝，无法通话')));
    });
  } catch (error) { throw error; }
  // #endif
}

async function prepareMediaAndPeer() {
  await requestMicPermission();
  if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('无法使用麦克风，请检查设备或权限设置');
  }
  // #ifdef H5
  if (window.isSecureContext === false) throw new Error('请刷新页面后重试');
  // #endif
  try {
    localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch (error) {
    throw new Error(error?.name === 'NotAllowedError' ? '麦克风权限被拒绝，无法通话' : '无法使用麦克风，请检查设备或权限设置');
  }
  const config = await api.calls.getIceConfig();
  setupPeerConnection(config);
  localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
}

async function sendOffer() {
  const offer = await pc.createOffer({ offerToReceiveAudio: true });
  await pc.setLocalDescription(offer);
  sendFrame({ type: 'CALL_SDP', callId: callState.callId, data: { description: { type: offer.type, sdp: offer.sdp } } }, true);
}

async function flushCandidates() {
  if (!pc || !remoteDescriptionSet) return;
  const queued = pendingCandidates.splice(0);
  for (const candidate of queued) {
    try { await pc.addIceCandidate(candidate); } catch (_) {}
  }
}

async function handleOfferAnswer(frame) {
  const description = frame.data?.description;
  if (!description?.sdp || !pc) return;
  try {
    await pc.setRemoteDescription({ type: description.type, sdp: description.sdp });
    remoteDescriptionSet = true;
    await flushCandidates();
    if (description.type === 'offer') {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendFrame({ type: 'CALL_SDP', callId: callState.callId, data: { description: { type: answer.type, sdp: answer.sdp } } }, true);
    }
  } catch (_) {
    if (callState.callId) sendFrame({ type: 'CALL_HANGUP', callId: callState.callId }, true);
    fail('语音协商失败，通话已结束');
  }
}

async function handleIce(frame) {
  if (!pc || !frame.data || !Object.prototype.hasOwnProperty.call(frame.data, 'candidate')) return;
  const candidate = frame.data.candidate;
  if (!candidate) return;
  if (!remoteDescriptionSet) { pendingCandidates.push(candidate); return; }
  try { await pc.addIceCandidate(candidate); } catch (_) {}
}

export async function startCall(peerId, peerName) {
  if (!peerId) return false;
  if (CALL_STATES.has(callState.status)) { toast('当前已有通话进行中'); return false; }
  if (!(await waitConnected())) { callState.error = '网络开小差了，请稍后重试'; toast(callState.error); return false; }
  cleanup();
  const callId = uuid();
  Object.assign(callState, {
    status: 'calling', callId, peerId: String(peerId), peerName: peerName || '同频的人',
    muted: false, remoteMuted: false, audioBlocked: false, connectionState: 'new', iceServerCount: 0, startedAt: null, error: ''
  });
  const sent = sendFrame({
    type: 'CALL_INVITE', requestId: callId, callId, to: String(peerId),
    data: { displayName: store.user?.nickname || 'soulmdo.com 用户', media: 'audio' }
  });
  if (!sent) { finish(null); return false; }
  startRingback();
  ringTimer = setTimeout(() => {
    if (callState.status === 'calling' && callState.callId) {
      sendFrame({ type: 'CALL_CANCEL', callId: callState.callId }, true);
      finish('无人接听');
    }
  }, 30000);
  return true;
}

export async function acceptCall() {
  if (callState.status !== 'ringing') return;
  clearRingTimer();
  stopCallAudio();
  callState.status = 'connecting';
  try {
    await prepareMediaAndPeer();
    if (!sendFrame({ type: 'CALL_ACCEPT', callId: callState.callId })) throw new Error('请稍后重试');
  } catch (error) {
    sendFrame({ type: 'CALL_REJECT', callId: callState.callId }, true);
    fail(error?.message || '暂时无法接听，请稍后重试');
  }
}

export function rejectCall() {
  if (callState.status !== 'ringing') return;
  sendFrame({ type: 'CALL_REJECT', callId: callState.callId }, true);
  finish('已拒绝来电');
}

export function hangup() {
  if (!CALL_STATES.has(callState.status)) return;
  const type = callState.status === 'calling' ? 'CALL_CANCEL' : callState.status === 'ringing' ? 'CALL_REJECT' : 'CALL_HANGUP';
  if (callState.callId) sendFrame({ type, callId: callState.callId }, true);
  finish(type === 'CALL_CANCEL' ? '已取消呼叫' : '通话已结束');
}

export function toggleMute() {
  if (!localStream || !['connecting', 'active'].includes(callState.status)) return;
  callState.muted = !callState.muted;
  localStream.getAudioTracks().forEach(track => { track.enabled = !callState.muted; });
  sendFrame({ type: 'CALL_MUTE', callId: callState.callId, data: { muted: callState.muted } }, true);
}

export async function enableRemoteAudio() {
  const ok = await playRemoteAudio();
  if (!ok) toast('请再点一下通话页面以开启声音');
  return ok;
}

function handleInvite(frame) {
  if (CALL_STATES.has(callState.status)) return;
  const data = frame.data || {};
  const peerId = String(data.senderId || frame.from || '');
  if (!frame.callId || !peerId) return;
  cleanup();
  Object.assign(callState, {
    status: 'ringing', callId: frame.callId, peerId, peerName: data.displayName || '同频的人',
    muted: false, remoteMuted: false, audioBlocked: false, connectionState: 'new', iceServerCount: 0, startedAt: null, error: ''
  });
  try { uni.vibrateLong({}); } catch (_) {}
  startIncomingRing();
  ringTimer = setTimeout(() => {
    if (callState.status === 'ringing' && callState.callId === frame.callId) {
      sendFrame({ type: 'CALL_REJECT', callId: frame.callId }, true);
      finish('未接来电，已结束');
    }
  }, 30000);
  const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
  const current = pages[pages.length - 1];
  if (!current || current.route !== 'pages/call/call') {
    uni.navigateTo({ url: '/pages/call/call?id=' + encodeURIComponent(peerId) });
  }
}

async function handleAccept(frame) {
  if (frame.callId !== callState.callId || callState.status !== 'calling') return;
  clearRingTimer();
  stopCallAudio();
  callState.status = 'connecting';
  try {
    await prepareMediaAndPeer();
    await sendOffer();
  } catch (error) {
    sendFrame({ type: 'CALL_HANGUP', callId: callState.callId }, true);
    fail(error?.message || '暂时无法建立通话，请稍后重试');
  }
}

function handleReject(frame) { if (frame.callId === callState.callId && callState.status === 'calling') finish('对方已拒绝'); }
function handleCancel(frame) { if (frame.callId === callState.callId && callState.status === 'ringing') finish('对方已取消呼叫'); }
function handleHangup(frame) { if (frame.callId === callState.callId && ['connecting', 'active'].includes(callState.status)) finish('对方已挂断'); }
// 被叫离线时后端不会建立通话会话，只发 CALL_UNAVAILABLE。
// 不立即挂断，保持本地回铃，由 30 秒 ringTimer 统一结束为无人接听。
function handleUnavailable() {}
function handleBusy(frame) { if (frame.callId === callState.callId && callState.status === 'calling') finish('对方正在通话中'); }
function handleSignalError(frame) { if (!frame.callId || frame.callId !== callState.callId) return; if (CALL_STATES.has(callState.status)) finish(null); }

on('CALL_INVITE', handleInvite);
on('CALL_ACCEPT', handleAccept);
on('CALL_REJECT', handleReject);
on('CALL_CANCEL', handleCancel);
on('CALL_HANGUP', handleHangup);
on('CALL_UNAVAILABLE', handleUnavailable);
on('CALL_BUSY', handleBusy);
on('CALL_SDP', frame => { if (frame.callId === callState.callId) handleOfferAnswer(frame); });
on('CALL_ICE', frame => { if (frame.callId === callState.callId) handleIce(frame); });
on('CALL_MUTE', frame => { if (frame.callId === callState.callId) callState.remoteMuted = Boolean(frame.data?.muted); });
on('ERROR', handleSignalError);
watch(() => signalState.connected, connected => {
  if (!connected && CALL_STATES.has(callState.status)) finish('网络开小差了，通话已结束');
});

export const call = { state: callState, start: startCall, accept: acceptCall, reject: rejectCall, hangup, toggleMute, enableRemoteAudio };
