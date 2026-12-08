import { CreateSermonUseCase } from '../../src/application/use-cases/sermons/CreateSermonUseCase';
import { Sermon, SermonSection } from '../../src/domain/entities/Sermon';
import { ISermonRepository } from '../../src/domain/repositories/ISermonRepository';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';

class InMemorySermonRepository implements ISermonRepository {
  public sermons: Sermon[] = [];

  async save(sermon: Sermon): Promise<void> {
    this.sermons.push(sermon);
  }

  async findByAuthor(authorId: string): Promise<Sermon[]> {
    return this.sermons.filter((s) => s.authorId === authorId);
  }
}

describe('Editor de Sermões Estruturados (CreateSermonUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let sermonRepository: InMemorySermonRepository;
  let sut: CreateSermonUseCase;

  const sampleSections: SermonSection[] = [
    {
      order: 1,
      heading: 'ABERTURA E FUNDAMENTO',
      scriptureRef: 'Colossenses 1:28',
      body: 'Apresentar todo homem perfeito em Cristo.',
    },
    {
      order: 2,
      heading: 'APLICAÇÃO PRÁTICA',
      body: 'Caminhada diária de discipulado e maturidade espiritual.',
    },
  ];

  const createPreacher = async (
    id: string,
    internalCode: string | null,
    role: SystemRole = 'ADMIN'
  ) => {
    const user = User.restore({
      id,
      internalCode,
      fullName: 'Pr. Daniel Almeida',
      birthDate: new Date('1982-09-15'),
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
    sermonRepository = new InMemorySermonRepository();
    sut = new CreateSermonUseCase(userRepository, sermonRepository);
  });

  it('deve criar um esboço de sermão estruturado e carimbar automaticamente o internalCode do pregador', async () => {
    await createPreacher('preacher-1', 'CCB-007', 'ADMIN');

    const sermon = await sut.execute({
      authorId: 'preacher-1',
      eventHeader: 'CULTO DE ENCERRAMENTO DE ANO JOVENS ADULTOS',
      title: 'Teleios na Prática',
      sections: sampleSections,
    });

    expect(sermon.eventHeader).toBe('CULTO DE ENCERRAMENTO DE ANO JOVENS ADULTOS');
    expect(sermon.title).toBe('Teleios na Prática');
    expect(sermon.sections).toHaveLength(2);
    // Carimbo automático exigido para o canto inferior direito do PDF
    expect(sermon.authorInternalCode).toBe('CCB-007');
    expect(sermonRepository.sermons).toHaveLength(1);
  });

  it('deve bloquear a criação se o pregador não possuir código interno atribuído', async () => {
    await createPreacher('preacher-sem-codigo', null, 'ADMIN');

    await expect(
      sut.execute({
        authorId: 'preacher-sem-codigo',
        eventHeader: 'CULTO DE DOMINGO',
        title: 'Fé e Perseverança',
        sections: sampleSections,
      })
    ).rejects.toThrow('Pregador sem código interno ativo para assinar o sermão.');
  });

  it('deve rejeitar sermão sem cabeçalho de evento, sem título ou sem tópicos', async () => {
    await createPreacher('preacher-1', 'CCB-007', 'MASTER');

    await expect(
      sut.execute({
        authorId: 'preacher-1',
        eventHeader: '',
        title: 'Título Válido',
        sections: sampleSections,
      })
    ).rejects.toThrow('O cabeçalho do culto/evento é obrigatório.');

    await expect(
      sut.execute({
        authorId: 'preacher-1',
        eventHeader: 'CULTO DE ENSINO',
        title: '   ',
        sections: sampleSections,
      })
    ).rejects.toThrow('O título do sermão é obrigatório.');

    await expect(
      sut.execute({
        authorId: 'preacher-1',
        eventHeader: 'CULTO DE ENSINO',
        title: 'Título Válido',
        sections: [],
      })
    ).rejects.toThrow('O sermão deve conter pelo menos um tópico estruturado.');
  });
});