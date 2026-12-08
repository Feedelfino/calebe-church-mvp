import { ListPastoralRecordsUseCase } from '../../src/application/use-cases/pastoral/ListPastoralRecordsUseCase';
import { PastoralNote } from '../../src/domain/entities/PastoralNote';
import { IPastoralRepository } from '../../src/domain/repositories/IPastoralRepository';
import { ISymmetricEncryptor } from '../../src/application/gateways/ISymmetricEncryptor';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';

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

describe('Listagem e Descriptografia Sigilosa (ListPastoralRecordsUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let pastoralRepository: InMemoryPastoralRepository;
  let encryptor: FakeSymmetricEncryptor;
  let sut: ListPastoralRecordsUseCase;

  const createActiveUser = async (id: string, role: SystemRole) => {
    const user = User.restore({
      id,
      internalCode: `CCB-${id}`,
      fullName: `Usuário ${id}`,
      birthDate: new Date('1985-06-10'),
      email: `${id}@calebechurch.com`,
      password: Password.fromHash('hashed_secret'),
      role,
      status: 'ACTIVE',
    });
    await userRepository.save(user);
    return user;
  };

  beforeEach(async () => {
    userRepository = new InMemoryUserRepository();
    pastoralRepository = new InMemoryPastoralRepository();
    encryptor = new FakeSymmetricEncryptor();
    sut = new ListPastoralRecordsUseCase(userRepository, pastoralRepository, encryptor);

    await pastoralRepository.save(
      PastoralNote.create({
        memberName: 'Membro A',
        category: 'Aconselhamento',
        encryptedSummary: 'ENC[Resumo confidencial do Pastor 1]',
        date: new Date('2026-12-08'),
        leaderId: 'pastor-1',
      })
    );

    await pastoralRepository.save(
      PastoralNote.create({
        memberName: 'Membro B',
        category: 'Discipulado',
        encryptedSummary: 'ENC[Resumo confidencial do Pastor 2]',
        date: new Date('2026-12-08'),
        leaderId: 'pastor-2',
      })
    );
  });

  it('deve retornar e descriptografar apenas os registros do próprio líder quando o cargo for ADMIN', async () => {
    await createActiveUser('pastor-1', 'ADMIN');

    const records = await sut.execute({ requesterId: 'pastor-1' });

    expect(records).toHaveLength(1);
    expect(records[0].memberName).toBe('Membro A');
    expect(records[0].summary).toBe('Resumo confidencial do Pastor 1');
  });

  it('deve retornar e descriptografar todos os registros quando o solicitante tiver cargo MASTER', async () => {
    await createActiveUser('master-1', 'MASTER');

    const records = await sut.execute({ requesterId: 'master-1' });

    expect(records).toHaveLength(2);
    expect(records[0].summary).toBe('Resumo confidencial do Pastor 1');
    expect(records[1].summary).toBe('Resumo confidencial do Pastor 2');
  });

  it('deve bloquear a listagem se o solicitante não possuir permissão ministerial', async () => {
    await createActiveUser('secretaria-1', 'SECRETARIADO');

    await expect(sut.execute({ requesterId: 'secretaria-1' })).rejects.toThrow(
      'Acesso negado: cargo sem permissão para consultar registros pastorais.'
    );
  });
});