import { useEffect, useRef, useState } from 'react';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevancia' },
  { value: 'featured', label: 'Destacados' },
  { value: 'popular', label: 'Popularidad' },
];

function Chevron({ open = false, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''} ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3.5 5.5v6.2a2 2 0 0 0 .6 1.4l6.8 6.8a2 2 0 0 0 2.8 0l4.2-4.2a2 2 0 0 0 0-2.8l-6.8-6.8a2 2 0 0 0-1.4-.6H5.5a2 2 0 0 0-2 2Z" />
      <circle cx="7.5" cy="8.5" r="1" />
    </svg>
  );
}

function SortIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7h10M4 12h7M4 17h4M17 5v14m0 0-3-3m3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FilterButton({ children, icon: Icon, open, onClick, active = false, ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={ariaLabel}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border px-0 text-sm font-semibold shadow-[0_4px_18px_rgba(0,0,0,0.16)] transition-colors focus:outline-none focus:ring-2 focus:ring-brand/40 sm:h-11 sm:w-auto sm:justify-between sm:gap-3 sm:px-3.5 ${
        active
          ? 'border-brand/70 bg-brand/10 text-brand'
          : 'border-warm-200 bg-warm-50/80 text-warm-800 hover:border-brand/60 hover:text-brand'
      }`}
    >
      <span className="flex items-center gap-2">
        <Icon />
        <span className="hidden sm:inline">{children}</span>
      </span>
      <Chevron open={open} className="hidden sm:block" />
    </button>
  );
}

function CategoryButtons({ categories, activeCategory, onCategoryChange, className = '' }) {
  return (
    <div
      className={`flex items-center gap-1.5 overflow-x-auto py-1.5 hide-scrollbar sm:gap-2 sm:py-2 ${className}`}
      role="tablist"
      aria-label="Filtrar por categoría"
    >
      {categories.map((category) => {
        const isActive = category === activeCategory;
        return (
          <button
            key={category}
            onClick={() => onCategoryChange(category)}
            role="tab"
            aria-selected={isActive}
            aria-label={`Filtrar: ${category}`}
            className={`
              flex-shrink-0 flex items-center gap-1.5
              px-2.5 py-1.5 rounded-full
              sm:px-4 sm:py-2
              whitespace-nowrap
              text-xs font-medium
              sm:text-sm
              transition-all duration-200
              active:scale-95 transform
              focus:outline-none focus:ring-2 focus:ring-brand/30
              ${isActive
                ? 'bg-brand text-black shadow-[0_0_24px_rgba(215,255,63,0.18)]'
                : 'border border-gold/40 bg-transparent text-gold hover:border-brand hover:text-brand'
              }
            `}
          >
            <span>{category}</span>
          </button>
        );
      })}
    </div>
  );
}

function CategoryFilter({
  categories,
  activeCategory,
  onCategoryChange,
  tags = [],
  tagCounts = {},
  selectedTags = [],
  onTagsChange,
  sortMode = 'relevance',
  onSortChange,
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const [tagQuery, setTagQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpenMenu(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const filteredTags = tags.filter(
    (tag) =>
      (tagCounts[tag.name] ?? 0) > 0 &&
      tag.name.toLocaleLowerCase('es').includes(tagQuery.toLocaleLowerCase('es'))
  );
  const selectedSort = SORT_OPTIONS.find((option) => option.value === sortMode);

  const toggleTag = (tagName) => {
    onTagsChange(
      selectedTags.includes(tagName)
        ? selectedTags.filter((tag) => tag !== tagName)
        : [...selectedTags, tagName]
    );
  };

  const tagMenu = openMenu === 'tags' && (
    <div className="absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-gold/15 bg-cream-50 p-3 shadow-2xl">
      <label className="relative block">
        <span className="sr-only">Buscar tags</span>
        <input
          type="search"
          value={tagQuery}
          onChange={(event) => setTagQuery(event.target.value)}
          placeholder="Buscar tags..."
          autoFocus
          className="h-11 w-full rounded-xl border border-gold/20 bg-cream-100 px-3 text-sm text-gold outline-none placeholder:text-warm-400 focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>

      <div className="mt-2 max-h-64 overflow-y-auto pr-1">
        {filteredTags.length > 0 ? (
          filteredTags.map((tag) => (
            <label
              key={tag.id ?? tag.name}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-gold transition hover:bg-brand/10"
            >
              <span className="flex min-w-0 items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedTags.includes(tag.name)}
                  onChange={() => toggleTag(tag.name)}
                  className="h-4 w-4 accent-brand"
                />
                <span className="truncate">{tag.name}</span>
              </span>
              <span className="text-xs text-warm-400">{tagCounts[tag.name] ?? 0}</span>
            </label>
          ))
        ) : (
          <p className="px-3 py-5 text-center text-sm text-warm-400">No se encontraron tags.</p>
        )}
      </div>

      {selectedTags.length > 0 && (
        <button
          type="button"
          onClick={() => onTagsChange([])}
          className="mt-2 w-full rounded-lg border border-gold/15 px-3 py-2 text-xs font-semibold text-brand transition hover:bg-brand/10"
        >
          Limpiar selección
        </button>
      )}
    </div>
  );

  const sortMenu = openMenu === 'sort' && (
    <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-52 rounded-2xl border border-gold/15 bg-cream-50 p-2 shadow-2xl">
      {SORT_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => {
            onSortChange(option.value);
            setOpenMenu(null);
          }}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-brand/10 ${
            sortMode === option.value ? 'font-semibold text-brand' : 'text-gold'
          }`}
        >
          {option.label}
          {sortMode === option.value && <span aria-hidden="true">✓</span>}
        </button>
      ))}
    </div>
  );

  return (
    <div ref={containerRef} className="sticky top-16 z-40 bg-cream-100/90 backdrop-blur-md">
      {activeCategory === 'Todos' ? (
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <CategoryButtons
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={onCategoryChange}
          />
        </div>
      ) : (
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1 sm:gap-6 sm:px-6 lg:px-8">
          <div className="relative shrink-0">
            <FilterButton
              icon={TagIcon}
              open={openMenu === 'tags'}
              onClick={() => setOpenMenu(openMenu === 'tags' ? null : 'tags')}
              active={selectedTags.length > 0}
              ariaLabel="Filtrar por tags"
            >
              <span>Tags{selectedTags.length ? ` (${selectedTags.length})` : ''}</span>
            </FilterButton>
            {tagMenu}
          </div>

          <CategoryButtons
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={onCategoryChange}
            className="min-w-0 flex-1 justify-start"
          />

          <div className="relative shrink-0">
            <FilterButton
              icon={SortIcon}
              open={openMenu === 'sort'}
              onClick={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
              active={sortMode !== 'relevance'}
              ariaLabel="Ordenar servicios"
            >
              <span>{selectedSort?.label ?? 'Relevancia'}</span>
            </FilterButton>
            {sortMenu}
          </div>
        </div>
      )}
    </div>
  );
}

export default CategoryFilter;
