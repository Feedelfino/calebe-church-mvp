import { randomUUID } from 'crypto';

export interface SermonSection {
  order: number;
  heading: string;
  scriptureRef?: string;
  body: string;
}

export interface SermonProps {
  id?: string;
  eventHeader: string;
  title: string;
  sections: SermonSection[];
  authorId: string;
  authorInternalCode: string;
  createdAt?: Date;
}

export class Sermon {
  public readonly id: string;
  public readonly eventHeader: string;
  public readonly title: string;
  public readonly sections: SermonSection[];
  public readonly authorId: string;
  public readonly authorInternalCode: string;
  public readonly createdAt: Date;

  private constructor(props: SermonProps) {
    this.id = props.id ?? randomUUID();
    this.eventHeader = props.eventHeader;
    this.title = props.title;
    this.sections = props.sections;
    this.authorId = props.authorId;
    this.authorInternalCode = props.authorInternalCode;
    this.createdAt = props.createdAt ?? new Date();
  }

  public static create(props: Omit<SermonProps, 'id' | 'createdAt'>): Sermon {
    if (!props.eventHeader || props.eventHeader.trim().length === 0) {
      throw new Error('O cabeçalho do culto/evento é obrigatório.');
    }

    if (!props.title || props.title.trim().length === 0) {
      throw new Error('O título do sermão é obrigatório.');
    }

    if (!props.sections || props.sections.length === 0) {
      throw new Error('O sermão deve conter pelo menos um tópico estruturado.');
    }

    if (!props.authorInternalCode || props.authorInternalCode.trim().length === 0) {
      throw new Error('Pregador sem código interno ativo para assinar o sermão.');
    }

    // Ordena os tópicos pelo número de ordem para garantir consistência no PDF
    const orderedSections = [...props.sections].sort((a, b) => a.order - b.order);

    return new Sermon({
      ...props,
      eventHeader: props.eventHeader.trim(),
      title: props.title.trim(),
      sections: orderedSections,
      authorInternalCode: props.authorInternalCode.trim(),
    });
  }

  public static restore(props: SermonProps): Sermon {
    return new Sermon(props);
  }
}