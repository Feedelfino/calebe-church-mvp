import { Password } from '../value-objects/Password';

export type UserStatus = 'PENDING' | 'ACTIVE' | 'BLOCKED';

export interface UserProps {
  id?: string;
  internalCode?: string | null;
  fullName: string;
  birthDate: Date;
  email: string;
  password: Password;
  cargo?: string;
  uncao?: string;
  status?: UserStatus;
}

export class User {
  public readonly id?: string;
  public readonly internalCode: string | null;
  public readonly fullName: string;
  public readonly birthDate: Date;
  public readonly email: string;
  public readonly password: Password;
  public readonly cargo?: string;
  public readonly uncao?: string;
  public readonly status: UserStatus;

  private constructor(props: UserProps) {
    this.id = props.id;
    this.internalCode = props.internalCode ?? null;
    this.fullName = props.fullName;
    this.birthDate = props.birthDate;
    this.email = props.email;
    this.password = props.password;
    this.cargo = props.cargo;
    this.uncao = props.uncao;
    this.status = props.status ?? 'PENDING';
  }

  public static registerFirstAccess(props: Omit<UserProps, 'status' | 'internalCode'>): User {
    const hasCargo = Boolean(props.cargo && props.cargo.trim().length > 0);
    const hasUncao = Boolean(props.uncao && props.uncao.trim().length > 0);

    if (!hasCargo && !hasUncao) {
      throw new Error('É obrigatório informar pelo menos o Cargo ou a Unção.');
    }

    return new User({
      ...props,
      internalCode: null,
      status: 'PENDING',
    });
  }
}