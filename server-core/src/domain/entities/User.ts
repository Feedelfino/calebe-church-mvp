import { randomUUID } from 'crypto';
import { Password } from '../value-objects/Password';

export type UserStatus = 'PENDING' | 'ACTIVE' | 'BLOCKED';

export type SystemRole =
  | 'MASTER'
  | 'ADMIN'
  | 'SECRETARIADO'
  | 'OFICIAIS'
  | 'LOUVOR'
  | 'FINANCEIRO';

export interface UserProps {
  id?: string;
  internalCode?: string | null;
  fullName: string;
  birthDate: Date;
  email: string;
  password: Password;
  cargo?: string;
  uncao?: string;
  role?: SystemRole;
  status?: UserStatus;
}

export class User {
  public readonly id?: string;
  private _internalCode: string | null;
  public readonly fullName: string;
  public readonly birthDate: Date;
  public readonly email: string;
  public readonly password: Password;
  public readonly cargo?: string;
  public readonly uncao?: string;
  private _role: SystemRole;
  private _status: UserStatus;

  private constructor(props: UserProps) {
    this.id = props.id;
    this._internalCode = props.internalCode ?? null;
    this.fullName = props.fullName;
    this.birthDate = props.birthDate;
    this.email = props.email;
    this.password = props.password;
    this.cargo = props.cargo;
    this.uncao = props.uncao;
    this._role = props.role ?? 'OFICIAIS';
    this._status = props.status ?? 'PENDING';
  }

  public get internalCode(): string | null {
    return this._internalCode;
  }

  public get role(): SystemRole {
    return this._role;
  }

  public get status(): UserStatus {
    return this._status;
  }

  public static registerFirstAccess(
    props: Omit<UserProps, 'status' | 'internalCode' | 'role'>
  ): User {
    const hasCargo = Boolean(props.cargo && props.cargo.trim().length > 0);
    const hasUncao = Boolean(props.uncao && props.uncao.trim().length > 0);

    if (!hasCargo && !hasUncao) {
      throw new Error('É obrigatório informar pelo menos o Cargo ou a Unção.');
    }

    return new User({
      ...props,
      id: props.id ?? randomUUID(),
      internalCode: null,
      role: 'OFICIAIS',
      status: 'PENDING',
    });
  }

  public static restore(props: UserProps): User {
    return new User(props);
  }

  public approve(assignedRole: SystemRole, internalCode: string): void {
    if (this._status !== 'PENDING') {
      throw new Error('Este usuário já está ativo ou bloqueado.');
    }

    this._role = assignedRole;
    this._internalCode = internalCode;
    this._status = 'ACTIVE';
  }
}