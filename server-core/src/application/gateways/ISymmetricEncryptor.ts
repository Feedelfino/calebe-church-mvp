export interface ISymmetricEncryptor {
  encrypt(plaintext: string): string;
  decrypt(ciphertext: string): string;
}