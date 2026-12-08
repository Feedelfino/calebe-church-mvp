import { Sermon, SermonSection } from '../../../domain/entities/Sermon';
import { ISermonRepository } from '../../../domain/repositories/ISermonRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';

export interface CreateSermonInput {
  authorId: string;
  eventHeader: string;
  title: string;
  sections: SermonSection[];
}

export class CreateSermonUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly sermonRepository: ISermonRepository
  ) {}

  async execute(input: CreateSermonInput): Promise<Sermon> {
    const preacher = await this.userRepository.findById(input.authorId);

    if (!preacher || preacher.status !== 'ACTIVE') {
      throw new Error('Pregador não encontrado ou inativo.');
    }

    if (!preacher.internalCode) {
      throw new Error('Pregador sem código interno ativo para assinar o sermão.');
    }

    // Carimba automaticamente o internalCode do pregador autenticado
    const sermon = Sermon.create({
      eventHeader: input.eventHeader,
      title: input.title,
      sections: input.sections,
      authorId: preacher.id!,
      authorInternalCode: preacher.internalCode,
    });

    await this.sermonRepository.save(sermon);

    return sermon;
  }
}