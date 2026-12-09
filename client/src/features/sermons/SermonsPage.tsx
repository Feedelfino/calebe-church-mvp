import { useState, type FormEvent } from 'react';
import { FileDown, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';

interface SectionDraft {
  heading: string;
  scriptureRef: string;
  body: string;
}

export function SermonsPage() {
  const { user } = useAuth();
  const [eventHeader, setEventHeader] = useState('Culto de Celebração - Domingo');
  const [title, setTitle] = useState('');
  const [sections, setSections] = useState<SectionDraft[]>([
    { heading: 'Introdução', scriptureRef: '', body: '' },
  ]);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function addSection() {
    setSections([...sections, { heading: '', scriptureRef: '', body: '' }]);
  }

  function removeSection(index: number) {
    if (sections.length === 1) return;
    setSections(sections.filter((_, idx) => idx !== index));
  }

  function updateSection(index: number, field: keyof SectionDraft, value: string) {
    setSections(sections.map((sec, idx) => (idx === index ? { ...sec, [field]: value } : sec)));
  }

  async function handleSaveSermon(event: FormEvent) {
    event.preventDefault();
    setStatus(null);

    try {
      const payload = {
        eventHeader,
        title,
        sections: sections.map((sec, idx) => ({
          order: idx + 1,
          heading: sec.heading,
          scriptureRef: sec.scriptureRef || undefined,
          body: sec.body,
        })),
      };

      const saved = await apiRequest<{ id: string; authorInternalCode: string }>('/api/sermons', {
        method: 'POST',
        body: payload,
      });

      setStatus({
        type: 'ok',
        text: `Sermão salvo e assinado com seu código (${saved.authorInternalCode})!`,
      });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Erro ao salvar sermão.',
      });
    }
  }

  async function handleDownloadPdf() {
    setStatus(null);
    try {
      const blob = await apiRequest<Blob>('/api/sermons/pdf', {
        method: 'POST',
        body: {
          event_header: eventHeader,
          title,
          author_internal_code: user?.internalCode || 'CCB-000',
          sections: sections.map((sec, idx) => ({
            order: idx + 1,
            heading: sec.heading,
            scripture_ref: sec.scriptureRef || null,
            body: sec.body,
          })),
        },
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sermao-${title.toLowerCase().replace(/\s+/g, '-') || 'oficial'}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Erro ao gerar PDF oficial.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Editor de Sermões Estruturados</h1>
        <p className="text-sm text-slate-500">
          Assinatura automática pelo seu código interno ({user?.internalCode ?? 'CCB'}) e exportação
          em PDF oficial.
        </p>
      </div>

      {status && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
            status.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {status.type === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSaveSermon}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Cabeçalho do Culto / Evento
            </label>
            <input
              type="text"
              required
              value={eventHeader}
              onChange={(e) => setEventHeader(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Título do Sermão</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: A Firmeza da Rocha"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-calebe-blue focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Tópicos Numerados</h2>
            <button
              type="button"
              onClick={addSection}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar Tópico
            </button>
          </div>

          {sections.map((sec, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-calebe-blue">Tópico {idx + 1}</span>
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSection(idx)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Título do tópico"
                  value={sec.heading}
                  onChange={(e) => updateSection(idx, 'heading', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Referência bíblica (ex: Mateus 7:24)"
                  value={sec.scriptureRef}
                  onChange={(e) => updateSection(idx, 'scriptureRef', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <textarea
                rows={3}
                required
                placeholder="Desenvolvimento do tópico..."
                value={sec.body}
                onChange={(e) => updateSection(idx, 'body', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-lg bg-calebe-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Salvar Esboço
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileDown className="h-4 w-4" />
            Exportar PDF Oficial
          </button>
        </div>
      </form>
    </div>
  );
}