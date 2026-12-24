import '../utils/forgeGlobalScope.js';
import forge from 'node-forge';

const ALGORITHM = 'RSA-OAEP-256+A256GCM';
const CLIENT_PUBLIC_KEY_HEADER = 'X-Client-Public-Key';
const OAEP_OPTIONS = () => ({
  md: forge.md.sha256.create(),
  mgf1: { md: forge.md.sha256.create() }
});

function stripBase64(value) {
  return String(value || '').replace(/\s+/g, '');
}

function toBase64(binary) {
  return stripBase64(forge.util.encode64(binary));
}

function fromBase64(value) {
  return forge.util.decode64(stripBase64(value));
}

function isEnvelope(value) {
  return Boolean(value) && typeof value === 'object'
    && value.alg === ALGORITHM
    && typeof value.encryptedKey === 'string'
    && typeof value.iv === 'string'
    && typeof value.ciphertext === 'string';
}

let clientKeysPromise = null;

function getClientKeys() {
  if (!clientKeysPromise) {
    clientKeysPromise = new Promise((resolve, reject) => {
      // Give the launch/loading render a frame before the pure-JS RSA keygen starts.
      setTimeout(() => {
        try {
          const pair = forge.pki.rsa.generateKeyPair({ bits: 2048, e: 0x10001 });
          const publicDer = forge.asn1.toDer(forge.pki.publicKeyToAsn1(pair.publicKey)).getBytes();
          resolve({ pair, publicHeader: toBase64(publicDer) });
        } catch (error) {
          reject(error);
        }
      }, 0);
    });
    clientKeysPromise.catch(() => { clientKeysPromise = null; });
  }
  return clientKeysPromise;
}

export async function getClientPublicKeyHeader() {
  const keys = await getClientKeys();
  return keys.publicHeader;
}

function decryptEnvelope(envelope, clientKeys) {
  if (!isEnvelope(envelope)) throw new Error('暂时无法连接，请稍后重试');
  const wrapped = clientKeys.pair.privateKey.decrypt(fromBase64(envelope.encryptedKey), 'RSA-OAEP', OAEP_OPTIONS());
  const aesKey = fromBase64(wrapped);
  const ciphertext = fromBase64(envelope.ciphertext);
  if (ciphertext.length <= 16) throw new Error('暂时无法连接，请稍后重试');
  const decipher = forge.cipher.createDecipher('AES-GCM', aesKey);
  decipher.start({
    iv: fromBase64(envelope.iv),
    tag: ciphertext.slice(-16)
  });
  decipher.update(forge.util.createBuffer(ciphertext.slice(0, -16)));
  if (!decipher.finish()) throw new Error('暂时无法连接，请稍后重试');
  return JSON.parse(forge.util.decodeUtf8(decipher.output.getBytes()));
}

export function isEncryptedPayload(value) {
  return isEnvelope(value);
}

export async function decryptResponsePayload(payload) {
  if (!isEnvelope(payload)) return payload;
  return decryptEnvelope(payload, await getClientKeys());
}

let serverKey = null;
let serverKeyPromise = null;

function requestServerKey() {
  return new Promise(async (resolve, reject) => {
    let clientHeader;
    try { clientHeader = await getClientPublicKeyHeader(); } catch (error) { reject(error); return; }
    uni.request({
      url: apiPublicKeyUrl(),
      method: 'GET',
      timeout: 30000,
      header: { Accept: 'application/json', [CLIENT_PUBLIC_KEY_HEADER]: clientHeader },
      success: resolve,
      fail: error => reject(new Error(error?.errMsg || '网络开小差了，请稍后再试'))
    });
  });
}

function apiPublicKeyUrl() {
  // Config import is kept out of this hot module to avoid a crypto/http cycle.
  let base = import.meta.env?.VITE_API_BASE || '';
  // #ifdef APP-PLUS
  if (!base) base = 'https://m.soulmdo.com';
  // #endif
  return base.replace(/\/+$/, '') + '/api/v1/crypto/public-key';
}

async function fetchServerKey() {
  const response = await requestServerKey();
  let payload = response.data;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); } catch (_) { payload = null; }
  }
  if (isEnvelope(payload)) payload = decryptEnvelope(payload, await getClientKeys());
  if (response.statusCode !== 200 || payload?.code !== 'OK' || !payload.data) {
    const error = new Error(payload?.message || '暂时无法连接，请稍后重试');
    error.status = response.statusCode;
    error.code = payload?.code;
    throw error;
  }
  const { keyId, algorithm, publicKey } = payload.data;
  if (algorithm !== ALGORITHM || !keyId || !publicKey) throw new Error('暂时无法连接，请稍后重试');
  const imported = forge.pki.publicKeyFromAsn1(forge.asn1.fromDer(fromBase64(publicKey)));
  return { keyId, publicKey: imported };
}

function getServerKey() {
  if (serverKey) return Promise.resolve(serverKey);
  if (!serverKeyPromise) {
    serverKeyPromise = fetchServerKey()
      .then(key => { serverKey = key; return key; })
      .finally(() => { serverKeyPromise = null; });
  }
  return serverKeyPromise;
}

export function resetServerKey() {
  serverKey = null;
  serverKeyPromise = null;
}

export async function encryptRequestBody(body) {
  const [clientKeys, key] = await Promise.all([getClientKeys(), getServerKey()]);
  const rawAesKey = forge.random.getBytesSync(32);
  const iv = forge.random.getBytesSync(12);
  const cipher = forge.cipher.createCipher('AES-GCM', rawAesKey);
  cipher.start({ iv });
  cipher.update(forge.util.createBuffer(forge.util.encodeUtf8(JSON.stringify(body))));
  if (!cipher.finish()) throw new Error('暂时无法连接，请稍后重试');
  const ciphertext = cipher.output.getBytes() + cipher.mode.tag.getBytes();
  const encryptedKey = key.publicKey.encrypt(toBase64(rawAesKey), 'RSA-OAEP', OAEP_OPTIONS());
  return {
    alg: ALGORITHM,
    keyId: key.keyId,
    encryptedKey: toBase64(encryptedKey),
    iv: toBase64(iv),
    ciphertext: toBase64(ciphertext)
  };
}

export { ALGORITHM, CLIENT_PUBLIC_KEY_HEADER };
