import { useEffect, useState, type FormEvent } from 'react';
import { Lock, PlusCircle, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/apiClient';

interface PastoralRecord {
  id: string;
  memberName: string;
  category: string;
  summary: string;
  date: string;
}

export function PastoralPage() {
  const [records, setRecords] = useState<PastoralRecord[]>([]);
  const [memberName, setMemberName] = useState('');
  const [category, setCategory] = useState('Aconselhamento');
  const [summary, setSummary] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);

  async function loadRecords() {
    try {
      const data = await apiRequest<PastoralRecord[]>('/api/pastoral');
      setRecords(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar registros sigilosos.');
    }
  }

  useEffect(() => {
    loadRecords();
  }, []);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);

    try {
      await apiRequest('/api/pastoral', {
        method: 'POST',
        body: { memberName, category, summary, date },
      });
      setMemberName('');
      setSummary('');
      await loadRecords();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao salvar registro pastoral.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Área Pastoral Sigilosa</h1>
          <p className="text-sm text-slate-500">
            Registros protegidos com criptografia AES-256-GCM em repouso.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          <Lock className="h-3.5 w-3.5" />
          Sigilo Ministerial
        </span>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <PlusCircle className="h-5 w-5 text-calebe-blue" />
          <span>Novo Atendimento / Discipulado</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Membro Atendido</label>
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Categoria</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            >
              <option value="Aconselhamento">Aconselhamento</option>
              <option value="Discipulado">Discipulado</option>
              <option value="Visita Pastoral">Visita Pastoral</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Data</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Resumo Confidencial (Criptografado)
          </label>
          <textarea
            rows={3}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Anotações pastorais..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg bg-calebe-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Salvar com Criptografia
        </button>
      </form>

      <div className="space-y-3">
        {records.map((rec) => (
          <div key={rec.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">{rec.memberName}</span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {rec.category} • {new Date(rec.date).toLocaleDateString('pt-BR')}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-700 whitespace-pre-line">{rec.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}