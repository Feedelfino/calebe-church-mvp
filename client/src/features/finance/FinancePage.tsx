import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpCircle, ArrowDownCircle, Wallet, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/apiClient';

interface TransactionItem {
  id: string;
  type: 'ENTRADA' | 'SAIDA';
  category: string;
  description: string;
  amount: number;
  transactionDate: string;
}

interface SummaryResponse {
  totalEntradas: number;
  totalSaidas: number;
  saldoAtual: number;
  transactions: TransactionItem[];
}

export function FinancePage() {
  const [summary, setSummary] = useState<SummaryResponse>({
    totalEntradas: 0,
    totalSaidas: 0,
    saldoAtual: 0,
    transactions: [],
  });

  const [type, setType] = useState<'ENTRADA' | 'SAIDA'>('ENTRADA');
  const [category, setCategory] = useState('Dízimos e Ofertas');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [error, setError] = useState<string | null>(null);

  async function loadSummary() {
    try {
      const data = await apiRequest<SummaryResponse>('/api/finance/summary');
      setSummary(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar balanço financeiro.');
    }
  }

  useEffect(() => {
    loadSummary();
  }, []);

  async function handleRecord(event: FormEvent) {
    event.preventDefault();
    setError(null);

    try {
      await apiRequest('/api/finance/transactions', {
        method: 'POST',
        body: {
          type,
          category,
          description,
          amount: Number(amount),
          transactionDate,
        },
      });
      setDescription('');
      setAmount('');
      await loadSummary();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao registrar movimentação.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tesouraria & Prestação de Contas</h1>
        <p className="text-sm text-slate-500">
          Controle blindado de entradas, saídas e rastreabilidade por auditoria.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>TOTAL ENTRADAS</span>
            <ArrowUpCircle className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            R$ {summary.totalEntradas.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>TOTAL SAÍDAS</span>
            <ArrowDownCircle className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-700">
            R$ {summary.totalSaidas.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>SALDO ATUAL</span>
            <Wallet className="h-4 w-4 text-calebe-blue" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            R$ {summary.saldoAtual.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Formulário de Lançamento */}
      <form
        onSubmit={handleRecord}
        className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-4 sm:p-6"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Tipo</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'ENTRADA' | 'SAIDA')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ENTRADA">ENTRADA</option>
            <option value="SAIDA">SAÍDA</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Categoria</label>
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Valor (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Data</label>
          <input
            type="date"
            required
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="mb-1 block text-xs font-medium text-slate-700">Descrição</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Culto de Domingo / Pagamento Energia"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full rounded-lg bg-calebe-blue py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Lançar
          </button>
        </div>
      </form>

      {/* Extrato */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Descrição</th>
              <th className="px-4 py-3 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.transactions.map((tx) => (
              <tr key={tx.id}>
                <td className="px-4 py-3 text-slate-600">
                  {new Date(tx.transactionDate).toLocaleDateString('pt-BR')}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      tx.type === 'ENTRADA'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {tx.type}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">{tx.category}</td>
                <td className="px-4 py-3 text-slate-600">{tx.description}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  R$ {tx.amount.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}