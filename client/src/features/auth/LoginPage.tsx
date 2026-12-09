import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Church } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { CaptchaBox } from '../../components/common/CaptchaBox';
import { ApiError } from '../../services/apiClient';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    if (!captchaToken) {
      setErrorMessage('Por favor, confirme a verificação CAPTCHA antes de entrar.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn(email, password, captchaToken);
      navigate('/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Não foi possível conectar ao servidor.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-calebe-blue text-white">
            <Church className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Calebe Church ERP</h1>
          <p className="mt-1 text-sm text-slate-500">
            Acesso restrito à liderança, ministérios e administração
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">E-mail</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@calebechurch.com"
                className="w-full rounded-lg border border-slate-300 py-2.5 pr-3 pl-10 text-sm focus:border-calebe-blue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Senha</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 py-2.5 pr-3 pl-10 text-sm focus:border-calebe-blue focus:outline-none"
              />
            </div>
          </div>

          <CaptchaBox onVerify={setCaptchaToken} />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-calebe-blue py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? 'Autenticando...' : 'Entrar no Sistema'}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <p className="text-sm text-slate-600">
            Ainda não possui acesso liberado?{' '}
            <Link
              to="/primeiro-acesso"
              className="font-semibold text-calebe-blue hover:underline"
            >
              Solicitar Primeiro Acesso
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}