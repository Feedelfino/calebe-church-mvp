import { Aes256Encryptor } from '../../src/infrastructure/security/Aes256Encryptor';

describe('Criptografia Simétrica AES-256-GCM (Aes256Encryptor)', () => {
  // Chave de 32 bytes (64 caracteres hexadecimais) exigida pelo algoritmo AES-256
  const validHexKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('deve criptografar e descriptografar um texto confidencial preservando o conteúdo original', () => {
    const encryptor = new Aes256Encryptor(validHexKey);
    const originalText = 'Aconselhamento familiar: acompanhamento semanal de discipulado.';

    const encrypted = encryptor.encrypt(originalText);

    // Garante que o texto cifrado não contém o texto original em claro
    expect(encrypted).not.toContain('Aconselhamento');
    expect(encrypted).not.toBe(originalText);

    const decrypted = encryptor.decrypt(encrypted);
    expect(decrypted).toBe(originalText);
  });

  it('deve gerar IVs diferentes a cada criptografia mesmo para textos idênticos', () => {
    const encryptor = new Aes256Encryptor(validHexKey);
    const text = 'Nota confidencial';

    const firstCipher = encryptor.encrypt(text);
    const secondCipher = encryptor.encrypt(text);

    // Evita análise de padrões no banco de dados
    expect(firstCipher).not.toBe(secondCipher);
  });

  it('deve falhar ao descriptografar se o texto cifrado for adulterado no banco', () => {
    const encryptor = new Aes256Encryptor(validHexKey);
    const encrypted = encryptor.encrypt('Dado protegido por AuthTag GCM');

    // Simula corrupção ou adulteração direta no PostgreSQL
    const tampered = encrypted.slice(0, -4) + 'ffff';

    expect(() => encryptor.decrypt(tampered)).toThrow();
  });

  it('deve rejeitar chaves que não possuam exatamente 32 bytes (64 chars hex)', () => {
    expect(() => new Aes256Encryptor('chave-curta-invalida')).toThrow(
      'A chave AES-256 deve ter 32 bytes (64 caracteres hexadecimais).'
    );
  });
});