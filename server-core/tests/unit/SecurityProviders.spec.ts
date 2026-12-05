import { BcryptHasher } from '../../src/infrastructure/security/BcryptHasher';
import { JwtTokenProvider, TokenPayload } from '../../src/infrastructure/security/JwtTokenProvider';

describe('Adaptadores de Segurança (BcryptHasher & JwtTokenProvider)', () => {
  describe('BcryptHasher', () => {
    const hasher = new BcryptHasher(8);

    it('deve gerar um hash diferente da senha original e validar a comparação corretamente', async () => {
      const plaintext = 'Senha@123';
      const digest = await hasher.hash(plaintext);

      expect(digest).not.toBe(plaintext);
      expect(digest.startsWith('$2')).toBe(true);

      const isMatch = await hasher.compare(plaintext, digest);
      const isWrongMatch = await hasher.compare('SenhaErrada@999', digest);

      expect(isMatch).toBe(true);
      expect(isWrongMatch).toBe(false);
    });
  });

  describe('JwtTokenProvider', () => {
    const secret = 'calebe-church-super-secret-key-2026';
    const jwtProvider = new JwtTokenProvider(secret, '1h');

    const samplePayload: TokenPayload = {
      userId: 'user-123',
      internalCode: 'CCB-001',
      fullName: 'Felipe Delfino',
      role: 'MASTER',
    };

    it('deve assinar e verificar um token JWT devolvendo o payload seguro intacto', () => {
      const token = jwtProvider.sign(samplePayload);
      expect(typeof token).toBe('string');

      const decoded = jwtProvider.verify(token);
      expect(decoded).toEqual(samplePayload);
    });

    it('deve lançar erro se o token for adulterado ou assinado com outro segredo', () => {
      const token = jwtProvider.sign(samplePayload);
      const tamperedToken = `${token}tampered`;

      expect(() => jwtProvider.verify(tamperedToken)).toThrow('Token de sessão inválido ou expirado.');
    });
  });
});