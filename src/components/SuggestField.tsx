import { useRef, useState, useEffect } from 'react';

interface SuggestFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  textarea?: boolean;
  required?: boolean;
  rows?: number;
  autoFocus?: boolean;
  inputClass: string;
}

export function SuggestField({
  label,
  value,
  onChange,
  suggestions,
  placeholder,
  textarea,
  required,
  rows = 2,
  autoFocus,
  inputClass,
}: SuggestFieldProps) {
  const [open, setOpen] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
  }, []);

  const typed = value.split(',').map((x) => x.trim());
  const current = typed[typed.length - 1] ?? '';
  const before = value.slice(0, value.length - current.length);
  const matches =
    current.length > 0
      ? suggestions.filter(
          (s) =>
            s.toLowerCase().includes(current.toLowerCase()) &&
            !typed.slice(0, -1).some((t) => t.toLowerCase() === s.toLowerCase())
        ).slice(0, 6)
      : [];

  const apply = (s: string) => {
    const rest = typed.slice(0, -1).join(', ');
    onChange(rest ? `${rest}, ${s}, ` : `${s}, `);
    setOpen(false);
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-sand-700 mb-1.5">
        {label} {required && <span className="text-accent-500">*</span>}
      </label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => { blurTimer.current = setTimeout(() => setOpen(false), 150); }}
          className={`${inputClass} resize-none`}
          rows={rows}
          placeholder={placeholder}
          autoFocus={autoFocus}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => { blurTimer.current = setTimeout(() => setOpen(false), 150); }}
          className={inputClass}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
        />
      )}
      {open && matches.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-sand-200 rounded-xl shadow-float overflow-hidden max-h-44 overflow-y-auto">
          {matches.map((s) => (
            <li key={s}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); apply(s); }}
                className="w-full text-left px-4 py-2 text-sm text-sand-700 hover:bg-teal-50 hover:text-teal-700 transition-colors"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
