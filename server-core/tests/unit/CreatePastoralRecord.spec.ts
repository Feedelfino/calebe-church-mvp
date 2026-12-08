import { CreatePastoralRecordUseCase } from '../../src/application/use-cases/pastoral/CreatePastoralRecordUseCase';
import { PastoralNote } from '../../src/domain/entities/PastoralNote';
import { IPastoralRepository } from '../../src/domain/repositories/IPastoralRepository';
import { ISymmetricEncryptor } from '../../src/application/gateways/ISymmetricEncryptor';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';

// Dublê de criptografia determinístico para isolar o teste unitário do Caso de Uso
class FakeSymmetricEncryptor implements ISymmetricEncryptor {
  encrypt(plaintext: string): string {
    return `ENC[${plaintext}]`;
  }

  decrypt(ciphertext: string): string {
    return ciphertext.replace(/^ENC\[|\]$/g, '');
  }
}

class InMemoryPastoralRepository implements IPastoralRepository {
  public notes: PastoralNote[] = [];

  async save(note: PastoralNote): Promise<void> {
    this.notes.push(note);
  }

  async findAll(): Promise<PastoralNote[]> {
    return this.notes;
  }
}

describe('Registro Sigiloso de Aconselhamento e Discipulado (CreatePastoralRecordUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let pastoralRepository: InMemoryPastoralRepository;
  let encryptor: FakeSymmetricEncryptor;
  let sut: CreatePastoralRecordUseCase;

  const createActiveLeader = async (id: string, role: SystemRole = 'ADMIN') => {
    const user = User.restore({
      id,
      internalCode: `CCB-${id}`,
      fullName: 'Pastor Marcos',
      birthDate: new Date('1980-04-12'),
      email: `${id}@calebechurch.com`,
      password: Password.fromHash('hashed_secret'),
      role,
      status: 'ACTIVE',
    });
    await userRepository.save(user);
    return user;
  };

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    pastoralRepository = new InMemoryPastoralRepository();
    encryptor = new FakeSymmetricEncryptor();
    sut = new CreatePastoralRecordUseCase(userRepository, pastoralRepository, encryptor);
  });

  it('deve salvar o registro pastoral com o resumo criptografado no repositório', async () => {
    await createActiveLeader('leader-1', 'ADMIN');

    const note = await sut.execute({
      leaderId: 'leader-1',
      memberName: 'Lucas Andrade',
      category: 'Discipulado',
      summary: 'Primeiro encontro de integração e estudo bíblico.',
      date: new Date('2026-12-08'),
    });

    expect(note.memberName).toBe('Lucas Andrade');
    // O resumo armazenado na entidade/banco deve estar criptografado
    expect(note.encryptedSummary).toBe('ENC[Primeiro encontro de integração e estudo bíblico.]');
    expect(pastoralRepository.notes).toHaveLength(1);
  });

  it('deve validar a regra de sigilo da entidade: apenas o líder autor ou MASTER podem visualizar', () => {
    const note = PastoralNote.create({
      memberName: 'Mariana Costa',
      category: 'Aconselhamento',
      encryptedSummary: 'ENC[Sigilo pastoral]',
      date: new Date('2026-12-08'),
      leaderId: 'leader-1',
    });

    expect(note.canBeViewedBy('leader-1', 'ADMIN')).toBe(true);
    expect(note.canBeViewedBy('master-99', 'MASTER')).toBe(true);
    expect(note.canBeViewedBy('other-leader', 'ADMIN')).toBe(false);
    expect(note.canBeViewedBy('oficial-1', 'OFICIAIS')).toBe(false);
  });

  it('deve bloquear criação se o usuário não estiver ativo ou não tiver cargo ministerial/liderança', async () => {
    await createActiveLeader('louvor-1', 'LOUVOR');

    await expect(
      sut.execute({
        leaderId: 'louvor-1',
        memberName: 'Lucas Andrade',
        category: 'Aconselhamento',
        summary: 'Tentativa sem permissão ministerial.',
        date: new Date('2026-12-08'),
      })
    ).rejects.toThrow('Acesso negado: cargo sem permissão para registros pastorais.');
  });

  it('deve rejeitar registro se o nome do membro ou o resumo estiverem vazios', async () => {
    await createActiveLeader('leader-1', 'MASTER');

    await expect(
      sut.execute({
        leaderId: 'leader-1',
        memberName: '   ',
        category: 'Aconselhamento',
        summary: 'Resumo válido',
        date: new Date('2026-12-08'),
      })
    ).rejects.toThrow('O nome do membro atendido é obrigatório.');
  });
});