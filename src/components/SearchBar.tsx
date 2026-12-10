import React from 'react';
import { Loader2, Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClear?: () => void;
  placeholder?: string;
  loading?: boolean;
  className?: string;
  inputClassName?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'ابحث عن منتج ...',
  loading = false,
  className = '',
  inputClassName = '',
}: SearchBarProps) {
  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={`flex items-center gap-2 bg-[#F7F7F7] border border-[#E8E8E8] rounded-xl px-3 h-11 focus-within:border-[#FF7900] focus-within:bg-white transition-colors ${className}`}
    >
      <button
        type="submit"
        aria-label="تنفيذ البحث"
        className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:text-[#FF7900] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#FF7900]" />
        ) : (
          <Search className="w-4 h-4" />
        )}
      </button>

      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="ابحث عن منتج"
        className={`flex-1 min-w-0 bg-transparent text-sm text-[#171717] placeholder:text-neutral-400 focus:outline-none ${inputClassName}`}
      />

      {value.length > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            onClear?.();
          }}
          aria-label="مسح نص البحث"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-200/70 hover:text-[#171717] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </form>
  );
}
