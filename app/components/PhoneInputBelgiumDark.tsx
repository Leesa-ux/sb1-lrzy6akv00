'use client';

import { useState } from 'react';

interface PhoneInputBelgiumDarkProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
}

// Accepts any Belgian format and returns "+32 XXX XX XX XX"
function normalizeToLocal(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0032')) digits = digits.slice(4);
  else if (digits.startsWith('32')) digits = digits.slice(2); // handles "+32 ..." prefix while typing
  if (digits.startsWith('0') && digits.length > 1) digits = digits.slice(1);
  return digits.slice(0, 9);
}

function formatDisplay(local9: string): string {
  if (!local9) return '';
  const d = local9.slice(0, 9);
  if (d.length <= 3) return `+32 ${d}`;
  if (d.length <= 5) return `+32 ${d.slice(0, 3)} ${d.slice(3)}`;
  if (d.length <= 7) return `+32 ${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5)}`;
  return `+32 ${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
}

export function PhoneInputBelgiumDark({
  value,
  onChange,
  disabled = false,
  required = false
}: PhoneInputBelgiumDarkProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const local = normalizeToLocal(e.target.value);
    const formatted = formatDisplay(local);
    onChange(formatted);
    setValidationError(local.length > 0 && local.length < 9 ? 'Numéro incomplet' : null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const local = normalizeToLocal(e.clipboardData.getData('text'));
    const formatted = formatDisplay(local);
    onChange(formatted);
    setValidationError(local.length > 0 && local.length < 9 ? 'Numéro incomplet' : null);
  };

  return (
    <div className="space-y-1">
      <input
        type="tel"
        inputMode="tel"
        required={required}
        value={value}
        onChange={handleChange}
        onPaste={handlePaste}
        placeholder="0488 886 947"
        disabled={disabled}
        className={`w-full bg-slate-900/60 border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 ${
          validationError
            ? 'border-rose-500 focus:ring-rose-400'
            : 'border-white/10 focus:ring-fuchsia-400'
        }`}
        autoComplete="tel"
      />

      {validationError && (
        <p className="text-xs text-rose-400 flex items-center gap-1 px-1">
          <span>⚠</span>
          <span>{validationError}</span>
        </p>
      )}
    </div>
  );
}
