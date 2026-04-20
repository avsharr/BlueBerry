// Клиентское шифрование чувствительных полей перед записью в БД.
//
// Стратегия:
//  - Мастер-ключ генерируется один раз при регистрации, хранится в SecureStore
//    (Keychain на iOS, EncryptedSharedPreferences на Android).
//  - Для шифрования используем AES-GCM (симметричное, с аутентификацией).
//  - expo-crypto не предоставляет AES напрямую, поэтому используем Web Crypto
//    API через глобальный crypto.subtle (доступен в Hermes 0.74+ через полифилл
//    или нативно в RN 0.73+ через react-native-quick-crypto при необходимости).
//
// На web — используется нативный window.crypto.
// Для RN в production рекомендуется установить react-native-quick-crypto
// и замапить на globalThis.crypto.

import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const MASTER_KEY_ID = 'vm_master_key_v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  // btoa недоступен в RN без полифилла; используем глобальный Buffer если есть
  if (typeof btoa === 'function') return btoa(binary);
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return Buffer.from(binary, 'binary').toString('base64');
}

function fromBase64(b64: string): Uint8Array {
  const binary =
    typeof atob === 'function'
      ? atob(b64)
      : // eslint-disable-next-line @typescript-eslint/no-require-imports
        Buffer.from(b64, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getMasterKeyBytes(): Promise<Uint8Array> {
  let stored = await SecureStore.getItemAsync(MASTER_KEY_ID);
  if (!stored) {
    // 32 байта = AES-256
    const random = Crypto.getRandomBytes(32);
    stored = toBase64(random);
    await SecureStore.setItemAsync(MASTER_KEY_ID, stored);
  }
  return fromBase64(stored);
}

async function getCryptoKey(): Promise<CryptoKey> {
  const raw = await getMasterKeyBytes();
  // @ts-expect-error: crypto.subtle типизирован на web, в RN доступен через полифилл
  return globalThis.crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  );
}

export interface EncryptedPayload {
  ciphertext: string; // base64
  iv: string; // base64
  v: 1;
}

export async function encryptString(plaintext: string): Promise<EncryptedPayload> {
  const key = await getCryptoKey();
  const iv = Crypto.getRandomBytes(12);
  const encoded = new TextEncoder().encode(plaintext);
  // @ts-expect-error: см. выше
  const cipher: ArrayBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded,
  );
  return {
    ciphertext: toBase64(new Uint8Array(cipher)),
    iv: toBase64(iv),
    v: 1,
  };
}

export async function decryptString(payload: EncryptedPayload): Promise<string> {
  const key = await getCryptoKey();
  const iv = fromBase64(payload.iv);
  const data = fromBase64(payload.ciphertext);
  // @ts-expect-error: см. выше
  const plain: ArrayBuffer = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data,
  );
  return new TextDecoder().decode(plain);
}

/**
 * Удаляет мастер-ключ (вызывать при logout или «удалить все данные»).
 * После этого все зашифрованные поля становятся нечитаемыми.
 */
export async function wipeMasterKey(): Promise<void> {
  await SecureStore.deleteItemAsync(MASTER_KEY_ID);
}
