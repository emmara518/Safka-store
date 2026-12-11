import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowUpLeft, Loader2, Search, X } from 'lucide-react';
import { fetchProducts } from '../lib/api';
import { useRouter } from '../lib/router';
import type { SafkaProduct } from '../types/safka';
import { formatEgp } from './PriceDisplay';

interface SmartSearchProps {
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: (e: React.FormEvent) => void;
  onClear?: () => void;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}

export function SmartSearch({
  value: controlledValue,
  onChange: controlledOnChange,
  onSubmit: controlledOnSubmit,
  onClear,
  placeholder = 'ابحث عن منتج أو عرض ...',
  compact = false,
  className = '',
}: SmartSearchProps) {
  const { navigate } = useRouter();
  const [internalValue, setInternalValue] = useState('');
  const query = controlledValue !== undefined ? controlledValue : internalValue;

  const [suggestions, setSuggestions] = useState<SafkaProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef(0);
  const listboxId = useId();

  const updateQuery = (next: string) => {
    if (controlledOnChange) controlledOnChange(next);
    else setInternalValue(next);
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetchProducts({
          page: 1,
          size: 6,
          query: trimmed,
          availableOnly: true,
        });
        if (requestSeqRef.current !== seq) return;
        setSuggestions(res.items || []);
        setActiveIndex(-1);
      } catch {
        if (requestSeqRef.current !== seq) return;
        setSuggestions([]);
      } finally {
        if (requestSeqRef.current === seq) {
          setLoading(false);
        }
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    if (controlledOnSubmit) {
      controlledOnSubmit(e);
      return;
    }
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/products');
  };

  const handleSelectProduct = (productId: string) => {
    setDropdownOpen(false);
    navigate(`/product/${encodeURIComponent(productId)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen) return;
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (e.key === 'ArrowDown' && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelectProduct(suggestions[activeIndex]._id);
    }
  };

  const showSuggestionsPanel = dropdownOpen && query.trim().length >= 2;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form
        onSubmit={submitSearch}
        role="search"
        className={`flex items-center gap-2 bg-[#F7F7F7] border border-[#E8E8E8] rounded-xl px-2.5 transition-colors focus-within:border-[#FF7900] focus-within:bg-white ${
          compact ? 'h-10' : 'h-11'
        }`}
      >
        <button
          type="submit"
          aria-label="تنفيذ البحث"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#777777] hover:text-[#FF7900] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#FF7900]" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </button>

        <input
          type="search"
          role="combobox"
          aria-expanded={showSuggestionsPanel}
          aria-controls={listboxId}
          aria-autocomplete="list"
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            updateQuery(e.target.value);
            setDropdownOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="ابحث عن منتج"
          className="flex-1 min-w-0 bg-transparent text-sm text-[#171717] placeholder:text-[#777777] focus:outline-none"
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              updateQuery('');
              setSuggestions([]);
              setDropdownOpen(false);
              onClear?.();
            }}
            aria-label="مسح نص البحث"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#777777] hover:bg-neutral-200/70 hover:text-[#171717] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {showSuggestionsPanel && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="اقتراحات البحث"
          className="absolute top-full inset-x-0 mt-1.5 z-50 rounded-2xl border border-[#E8E8E8] bg-white shadow-[0_18px_40px_-14px_rgba(23,23,23,0.18)] overflow-hidden"
        >
          {loading && suggestions.length === 0 ? (
            <div className="px-4 py-4 flex items-center gap-2 text-xs text-[#777777]">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF7900]" />
              <span>جارٍ البحث في المنتجات ...</span>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3.5 text-xs text-[#777777] flex items-center justify-between gap-2">
              <span>لا توجد اقتراحات سريعة لـ &quot;{query.trim()}&quot;</span>
              <button
                type="button"
                onClick={submitSearch}
                className="font-bold text-[#FF7900] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                بحث شامل
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#E8E8E8]/70 max-h-72 overflow-y-auto">
                {suggestions.map((item, idx) => (
                  <li key={item._id} role="option" aria-selected={activeIndex === idx}>
                    <button
                      type="button"
                      onClick={() => handleSelectProduct(item._id)}
                      className={`w-full px-3 py-2.5 flex items-center gap-3 text-right transition-colors cursor-pointer ${
                        activeIndex === idx ? 'bg-[#F7F7F7]' : 'hover:bg-[#F7F7F7]'
                      }`}
                    >
                      <span className="w-11 h-11 rounded-lg bg-[#F7F7F7] border border-[#E8E8E8] overflow-hidden shrink-0 flex items-center justify-center">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <Search className="w-4 h-4 text-[#777777]" />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-xs sm:text-sm font-bold text-[#171717] truncate">
                          {item.name}
                        </span>
                        <span className="block text-[11px] text-[#777777] truncate mt-0.5">
                          {item.category.nameAr}
                        </span>
                      </span>
                      {item.pricing.suggestedPrice !== null && (
                        <span className="text-xs font-extrabold text-[#D93636] tabular-nums whitespace-nowrap shrink-0">
                          {formatEgp(item.pricing.suggestedPrice)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={submitSearch}
                className="w-full px-4 py-2.5 bg-[#F7F7F7] border-t border-[#E8E8E8] text-xs font-bold text-[#171717] hover:text-[#FF7900] flex items-center justify-between cursor-pointer"
              >
                <span>عرض كل نتائج &quot;{query.trim()}&quot;</span>
                <ArrowUpLeft className="w-4 h-4 text-[#FF7900]" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
