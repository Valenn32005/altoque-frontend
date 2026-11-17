import React, { useRef } from 'react';
import { Upload } from 'lucide-react';

interface DisputeChatLogSectionProps {
  value: string;
  onChange: (value: string) => void;
  maxChars?: number;
  disabled?: boolean;
}

const DEFAULT_MAX_CHARS = 1000;

export const DisputeChatLogSection: React.FC<DisputeChatLogSectionProps> = ({
  value,
  onChange,
  maxChars = DEFAULT_MAX_CHARS,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isOverLimit = value.length > maxChars;

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        onChange(text);
      }
    };
    reader.readAsText(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3 text-left">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt"
        onChange={handleFileUpload}
        className="hidden"
        disabled={disabled}
      />

      <p className="text-xs text-gray-500">
        Pegá hasta {maxChars} caracteres o adjuntá el texto exportado.
      </p>

      <div className="relative">
        <textarea
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder="Pegá los mensajes relevantes..."
          className={`w-full p-3.5 text-xs rounded-xl border bg-gray-50/50 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 transition ${
            isOverLimit
              ? 'border-red-300 focus:ring-red-200 bg-red-50/20'
              : 'border-gray-200 focus:ring-blue-100 focus:border-blue-400'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        />
        <div
          className={`text-[11px] font-medium text-right mt-1 ${
            isOverLimit ? 'text-red-600' : 'text-gray-400'
          }`}
        >
          {value.length} / {maxChars} caracteres
        </div>
      </div>

      {isOverLimit && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
          El registro ingresado supera el límite permitido. Reducí el registro a un máximo de {maxChars} caracteres.
        </div>
      )}

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled}
        className="w-full py-2.5 px-4 border border-blue-600 text-blue-600 rounded-xl text-xs font-semibold hover:bg-blue-50 transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <Upload className="w-4 h-4" />
        Adjuntar texto exportado (.txt)
      </button>
    </div>
  );
};
