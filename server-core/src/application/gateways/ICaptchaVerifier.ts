export interface ICaptchaVerifier {
  verify(token: string): Promise<boolean>;
}