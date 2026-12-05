export interface IHashGenerator {
  hash(plaintext: string): Promise<string>;
}
