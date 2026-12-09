import { useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';

export function SchedulePage() {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Louvor');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [approveId, setApproveId] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canApprove =
    user?.role === 'MASTER' || user?.role === 'ADMIN' || user?.role === 'SECRETARIADO';

  async function handleRequest(event: FormEvent) {
    event.preventDefault();
    setMessage(null);

    try {
      const created = await apiRequest<{ id: string; title: string; status: string }>(
        '/api/schedules',
        {
          method: 'POST',
          body: { title, department, startDate, endDate },
        }
      );

      setMessage({
        type: 'ok',
        text: `Solicitação "${created.title}" enviada (Status: ${created.status}) — ID: ${created.id}`,
      });
      setTitle('');
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Erro ao solicitar agendamento.',
      });
    }
  }

  async function handleApproveSchedule(event: FormEvent) {
    event.preventDefault();
    setMessage(null);

    try {
      await apiRequest(`/api/schedules/${approveId.trim()}/approve`, { method: 'PATCH' });
      setMessage({ type: 'ok', text: 'Evento aprovado e publicado na agenda oficial!' });
      setApproveId('');
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Erro ao aprovar evento.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Agenda Unificada</h1>
        <p className="text-sm text-slate-500">
          Solicitação de cultos, ensaios e reuniões com verificação automática de conflitos.
        </p>
      </div>

      {message && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
            message.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {message.type === 'ok' ? (
            <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2 text-calebe-blue">
          <CalendarPlus className="h-5 w-5" />
          <h2 className="font-semibold text-slate-900">Solicitar Reserva de Agenda</h2>
        </div>

        <form onSubmit={handleRequest} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Título do Evento</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Ensaio Geral do Louvor"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Departamento</label>
            <input
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Início</label>
            <input
              type="datetime-local"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Término</label>
            <input
              type="datetime-local"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-calebe-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Enviar Solicitação
            </button>
          </div>
        </form>
      </div>

      {canApprove && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-3 font-semibold text-slate-900">
            Moderação de Agenda (Secretariado / Admin)
          </h2>
          <form onSubmit={handleApproveSchedule} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              required
              value={approveId}
              onChange={(e) => setApproveId(e.target.value)}
              placeholder="UUID do evento solicitado"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Aprovar Horário
            </button>
          </form>
        </div>
      )}
    </div>
  );
}