import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Check, X } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/apiClient';

export function FirstAccessPage() {
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [cargo, setCargo] = useState('');
  const [uncao, setUncao] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Regras espelhadas do Value Object Password.ts do server-core
  const passwordRules = [
    { label: 'Mínimo de 8 caracteres', valid: password.length >= 8 },
    { label: 'Pelo menos 1 letra maiúscula', valid: /[A-Z]/.test(password) },
    { label: 'Pelo menos 1 número', valid: /[0-9]/.test(password) },
    { label: 'Pelo menos 1 caractere especial (!@#$...)', valid: /[^A-Za-z0-9]/.test(password) },
  ];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    if (!cargo.trim() && !uncao.trim()) {
      setErrorMessage('Informe seu Cargo e/ou sua Unção ministerial para solicitar acesso.');
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage('A senha e a confirmação de senha não coincidem.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest('/api/auth/first-access', {
        method: 'POST',
        body: {
          fullName,
          birthDate,
          email,
          cargo: cargo.trim() || undefined,
          uncao: uncao.trim() || undefined,
          password,
          passwordConfirmation,
        },
      });
      setIsSuccess(true);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Erro ao enviar solicitação de acesso.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-8">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl sm:p-8">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-600" />
          <h2 className="text-xl font-bold text-slate-900">Solicitação Enviada!</h2>
          <p className="mt-2 text-sm text-slate-600">
            Seu cadastro foi registrado com status <strong>Pendente</strong>. Assim que a equipe
            Master (Presidência / TI) aprovar seu perfil e gerar seu código interno, você poderá
            acessar o sistema.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block w-full rounded-lg bg-calebe-blue py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Voltar para o Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-8">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <Link
          to="/login"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao login
        </Link>

        <h1 className="text-2xl font-bold text-slate-900">Primeiro Acesso</h1>
        <p className="mt-1 text-sm text-slate-500">
          Preencha seus dados ministeriais para análise e liberação de acesso.
        </p>

        {errorMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nome Completo *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: João da Silva"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Data de Nascimento *
              </label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">E-mail *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@calebechurch.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Identificação Ministerial (preencha ao menos um) *
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Cargo</label>
                <input
                  type="text"
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                  placeholder="Ex: Tesoureiro, Líder Louvor"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Unção</label>
                <input
                  type="text"
                  value={uncao}
                  onChange={(e) => setUncao(e.target.value)}
                  placeholder="Ex: Pastor, Diácono, Presbítero"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Senha Forte *</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Confirmar Senha *
              </label>
              <input
                type="password"
                required
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
              />
            </div>
          </div>

          <ul className="space-y-1 rounded-lg bg-slate-50 p-3 text-xs">
            {passwordRules.map((rule) => (
              <li
                key={rule.label}
                className={`flex items-center gap-1.5 ${
                  rule.valid ? 'text-emerald-700 font-medium' : 'text-slate-500'
                }`}
              >
                {rule.valid ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-calebe-blue py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSubmitting ? 'Enviando solicitação...' : 'Solicitar Cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}