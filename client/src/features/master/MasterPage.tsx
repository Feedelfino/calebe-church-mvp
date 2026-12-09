import { useState, type FormEvent } from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/apiClient';
import type { SystemRole } from '../../types/auth';

const ASSIGNABLE_ROLES: SystemRole[] = [
  'ADMIN',
  'SECRETARIADO',
  'OFICIAIS',
  'LOUVOR',
  'FINANCEIRO',
  'MASTER',
];

export function MasterPage() {
  const [targetUserId, setTargetUserId] = useState('');
  const [assignedRole, setAssignedRole] = useState<SystemRole>('OFICIAIS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleApprove(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setIsLoading(true);

    try {
      const result = await apiRequest<{
        fullName: string;
        role: string;
        internalCode: string;
      }>(`/api/master/users/${targetUserId.trim()}/approve`, {
        method: 'PATCH',
        body: { assignedRole },
      });

      setFeedback({
        type: 'ok',
        text: `Usuário ${result.fullName} aprovado como ${result.role} — Código gerado: ${result.internalCode}`,
      });
      setTargetUserId('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Erro ao aprovar cadastro.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Painel Master (TI & Presidência)</h1>
        <p className="text-sm text-slate-500">
          Liberação de cadastros pendentes, atribuição de perfil RBAC e geração de código interno.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2 text-calebe-blue">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="font-semibold text-slate-900">Aprovar Solicitação de Acesso</h2>
        </div>

        {feedback && (
          <div
            className={`mb-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleApprove} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              ID da Solicitação (UUID do Usuário Pendente)
            </label>
            <input
              type="text"
              required
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              placeholder="Cole o UUID gerado no Primeiro Acesso"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Perfil RBAC</label>
            <select
              value={assignedRole}
              onChange={(e) => setAssignedRole(e.target.value as SystemRole)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            >
              {ASSIGNABLE_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-lg bg-calebe-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {isLoading ? 'Processando...' : 'Aprovar e Gerar Código Interno'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}