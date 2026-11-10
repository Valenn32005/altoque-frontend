import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { authService } from '../../services/authService';
import { searchService } from '../../services/searchService';
import type { Trade } from '../../types/auth';
import type { ProfessionalSummaryItem } from '../../types/search';

const SEARCH_PATH = '/buscar';
const TRADE_PARAM = 'oficio';
const NAME_PARAM = 'q';
const MAX_TRADE_SUGGESTIONS = 5;
const MAX_PROFESSIONAL_SUGGESTIONS = 5;
const MIN_NAME_LENGTH = 2;
const NAME_DEBOUNCE_MS = 300;

type SuggestionOption =
  | { readonly kind: 'trade'; readonly key: string; readonly trade: Trade }
  | {
      readonly kind: 'professional';
      readonly key: string;
      readonly professional: ProfessionalSummaryItem;
    }
  | { readonly kind: 'name'; readonly key: string; readonly term: string };

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

interface TradeSearchBoxProps {
  readonly placeholder: string;
}

/**
 * Buscador del header. Mientras se escribe sugiere oficios y profesionales por
 * nombre; al confirmar navega al catálogo (`/buscar?oficio=<código>` o
 * `/buscar?q=<nombre>`) o directo a la ficha del profesional elegido. Los
 * oficios se cargan recién al primer foco para no sumar un request por pantalla.
 */
export function TradeSearchBox({ placeholder }: TradeSearchBoxProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const tradesRequestedRef = useRef(false);
  const nameRequestIdRef = useRef(0);

  const [query, setQuery] = useState('');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalSummaryItem[]>([]);
  const [isSearchingNames, setIsSearchingNames] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loadFailed, setLoadFailed] = useState(false);

  const isOnSearchPage = location.pathname === SEARCH_PATH;
  const activeTradeCode = isOnSearchPage ? searchParams.get(TRADE_PARAM) : null;
  const activeName = isOnSearchPage ? (searchParams.get(NAME_PARAM)?.trim() ?? '') : '';
  const hasActiveFilter = Boolean(activeTradeCode) || activeName.length > 0;

  const loadTrades = () => {
    if (tradesRequestedRef.current) {
      return;
    }
    tradesRequestedRef.current = true;
    authService
      .listTrades()
      .then((result) => {
        setTrades(result);
        setLoadFailed(false);
      })
      .catch(() => {
        // Permite reintentar en el próximo foco.
        tradesRequestedRef.current = false;
        setLoadFailed(true);
      });
  };

  // Si la URL ya trae un filtro, el campo lo refleja.
  useEffect(() => {
    if (activeName) {
      setQuery(activeName);
      return;
    }
    if (!activeTradeCode) {
      return;
    }
    loadTrades();
    const match = trades.find((trade) => trade.code === activeTradeCode);
    if (match) {
      setQuery(match.name);
    }
  }, [activeName, activeTradeCode, trades]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Sugerencias de profesionales por nombre, con debounce y descarte de respuestas viejas.
  useEffect(() => {
    const term = query.trim();
    if (!isOpen || term.length < MIN_NAME_LENGTH) {
      nameRequestIdRef.current += 1;
      setProfessionals([]);
      setIsSearchingNames(false);
      return;
    }

    const requestId = ++nameRequestIdRef.current;
    setIsSearchingNames(true);
    const timer = setTimeout(() => {
      searchService
        .searchProfessionals({ tradeCode: '', q: term, size: MAX_PROFESSIONAL_SUGGESTIONS })
        .then((result) => {
          if (nameRequestIdRef.current === requestId) {
            setProfessionals([...result.content]);
            setIsSearchingNames(false);
          }
        })
        .catch(() => {
          if (nameRequestIdRef.current === requestId) {
            setProfessionals([]);
            setIsSearchingNames(false);
          }
        });
    }, NAME_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const options = useMemo<SuggestionOption[]>(() => {
    const term = query.trim();
    if (term.length === 0) {
      return [];
    }
    const normalizedTerm = normalize(term);
    const tradeOptions: SuggestionOption[] = trades
      .filter((trade) => normalize(trade.name).includes(normalizedTerm))
      .slice(0, MAX_TRADE_SUGGESTIONS)
      .map((trade) => ({ kind: 'trade', key: `trade-${trade.code}`, trade }));
    const professionalOptions: SuggestionOption[] = professionals.map((professional) => ({
      kind: 'professional',
      key: `pro-${professional.id}`,
      professional,
    }));
    return [
      ...tradeOptions,
      ...professionalOptions,
      { kind: 'name', key: 'name-search', term },
    ];
  }, [query, trades, professionals]);

  const hasTerm = query.trim().length > 0;
  const showList = isOpen && options.length > 0;

  const choose = (option: SuggestionOption) => {
    setIsOpen(false);
    setActiveIndex(-1);
    if (option.kind === 'trade') {
      setQuery(option.trade.name);
      navigate(`${SEARCH_PATH}?${TRADE_PARAM}=${encodeURIComponent(option.trade.code)}`);
    } else if (option.kind === 'professional') {
      setQuery(option.professional.fullName);
      navigate(`/profesionales/${option.professional.id}`);
    } else {
      navigate(`${SEARCH_PATH}?${NAME_PARAM}=${encodeURIComponent(option.term)}`);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!hasTerm) {
      return;
    }
    // Sin una opción resaltada: el primer oficio coincidente o, si no hay, búsqueda por nombre.
    const highlighted = options[activeIndex];
    const firstTrade = options.find((option) => option.kind === 'trade');
    const fallback = options.find((option) => option.kind === 'name');
    const chosen = highlighted ?? firstTrade ?? fallback;
    if (chosen) {
      choose(chosen);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && options.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === 'ArrowUp' && options.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleClear = () => {
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    if (isOnSearchPage && hasActiveFilter) {
      navigate(SEARCH_PATH);
    }
  };

  const renderOption = (option: SuggestionOption) => {
    if (option.kind === 'trade') {
      return (
        <>
          <span>{option.trade.name}</span>
          <span className="ml-2 text-xs text-slate-400">Oficio</span>
        </>
      );
    }
    if (option.kind === 'professional') {
      const tradeNames = option.professional.trades.map((trade) => trade.name).join(', ');
      return (
        <>
          <span>{option.professional.fullName}</span>
          {tradeNames && <span className="ml-2 text-xs text-slate-400">{tradeNames}</span>}
        </>
      );
    }
    return <span>Buscar profesionales llamados “{option.term}”</span>;
  };

  return (
    <div ref={containerRef} className="relative flex-1">
      <form role="search" onSubmit={handleSubmit} noValidate>
        <button
          type="submit"
          aria-label="Buscar"
          className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:text-slate-600"
        >
          <Search size={16} aria-hidden="true" />
        </button>
        <input
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          aria-label={placeholder}
          onFocus={() => {
            loadTrades();
            setIsOpen(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full rounded-full border border-transparent bg-slate-100 py-2.5 pl-10 pr-9 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
        />
        {hasTerm && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-600"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </form>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Sugerencias de búsqueda"
          aria-busy={isSearchingNames}
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={option.key}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              // mousedown (no click) para ganarle al blur del input.
              onMouseDown={(event) => {
                event.preventDefault();
                choose(option);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`cursor-pointer px-4 py-2 text-sm text-slate-700 ${
                index === activeIndex ? 'bg-slate-100' : ''
              } ${option.kind === 'name' ? 'border-t border-slate-100 text-slate-500' : ''}`}
            >
              {renderOption(option)}
            </li>
          ))}
        </ul>
      )}

      {isOpen && loadFailed && (
        <p
          role="status"
          className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-lg"
        >
          No pudimos cargar los oficios. Probá de nuevo en un momento.
        </p>
      )}
    </div>
  );
}
