import crypto from 'crypto';
import { ISymmetricEncryptor } from '../../application/gateways/ISymmetricEncryptor';

export class Aes256Encryptor implements ISymmetricEncryptor {
  private readonly key: Buffer;
  private readonly algorithm = 'aes-256-gcm';

  constructor(hexKey: string) {
    // AES-256 exige exatamente 32 bytes (64 caracteres hexadecimais)
    if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
      throw new Error('A chave AES-256 deve ter 32 bytes (64 caracteres hexadecimais).');
    }

    this.key = Buffer.from(hexKey, 'hex');
  }

  encrypt(plaintext: string): string {
    // IV aleatório de 12 bytes (padrão recomendado para GCM)
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    // Formato armazenado no banco: iv:authTag:ciphertext (tudo em hex)
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decrypt(ciphertext: string): string {
    const parts = ciphertext.split(':');
    if (parts.length !== 3) {
      throw new Error('Formato de dado criptografado inválido.');
    }

    const [ivHex, authTagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');

    const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  }
}