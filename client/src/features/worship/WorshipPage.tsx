import { Music, Wrench } from 'lucide-react';

export function WorshipPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-calebe-gold">
          <Music className="h-7 w-7" />
        </div>
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          <Wrench className="h-3.5 w-3.5" />
          Roadmap v2.1 • Em Construção
        </div>
        <h1 className="mt-2 text-xl font-bold text-slate-900">Ministério de Louvor</h1>
        <p className="mt-2 text-sm text-slate-600">
          O módulo de repertório cifrado, escalas de músicos e tonalidades está em desenvolvimento
          para a próxima versão. Enquanto isso, utilize a <strong>Agenda Unificada</strong> para
          reservar datas de ensaios e cultos.
        </p>
      </div>
    </div>
  );
}