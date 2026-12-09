import { useState } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';

interface CaptchaBoxProps {
  onVerify: (token: string) => void;
}

// Desafio anti-bot desacoplado (pronto para trocar por Cloudflare Turnstile / reCAPTCHA em produção)
export function CaptchaBox({ onVerify }: CaptchaBoxProps) {
  const [checked, setChecked] = useState(false);

  function handleToggle() {
    const nextState = !checked;
    setChecked(nextState);
    onVerify(nextState ? `human-verified-${Date.now()}` : '');
  }

  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-slate-50 px-4 py-3">
      <label className="flex cursor-pointer items-center gap-3 select-none">
        <input
          type="checkbox"
          checked={checked}
          onChange={handleToggle}
          className="h-5 w-5 rounded border-slate-300 text-calebe-blue focus:ring-calebe-blue"
        />
        <span className="text-sm font-medium text-slate-700">
          Prove que você não é um robô
        </span>
      </label>

      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        {checked ? (
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        <span>Segurança</span>
      </div>
    </div>
  );
}