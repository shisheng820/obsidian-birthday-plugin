import { setIcon } from 'obsidian';
import type { BirthdayEntry } from '../types';

export interface FilterState {
  searchQuery: string;
  selectedGroup: string;   // '' means "all"
  monthFilter: 'this' | 'next' | '';  // '' means no month filter
}

export interface FilterBarOptions {
  container: HTMLElement;
  entries: BirthdayEntry[];
  groupOrder: string[];
  onFilterChange: (state: FilterState) => void;
  initialState?: FilterState;
}

/**
 * Renders a filter bar with search input, group dropdown, and month quick-filters.
 * Calls onFilterChange whenever any filter changes.
 */
export function renderFilterBar(options: FilterBarOptions): {
  getState: () => FilterState;
  updateGroups: (entries: BirthdayEntry[]) => void;
} {
  const { container, entries, groupOrder, onFilterChange, initialState } = options;

  const state: FilterState = {
    searchQuery: initialState?.searchQuery ?? '',
    selectedGroup: initialState?.selectedGroup ?? '',
    monthFilter: initialState?.monthFilter ?? '',
  };

  const bar = container.createDiv({ cls: 'birthday-filter-bar' });

  // --- Search input ---
  const searchWrapper = bar.createDiv({ cls: 'birthday-filter-search' });
  const searchIcon = searchWrapper.createSpan({ cls: 'birthday-filter-search-icon' });
  setIcon(searchIcon, 'search');
  const searchInput = searchWrapper.createEl('input', {
    cls: 'birthday-filter-search-input',
    attr: { type: 'text', placeholder: '搜索名字...' },
  });
  if (state.searchQuery) searchInput.value = state.searchQuery;
  searchInput.addEventListener('input', () => {
    state.searchQuery = searchInput.value.trim();
    onFilterChange({ ...state });
  });

  // --- Group dropdown ---
  const groupWrapper = bar.createDiv({ cls: 'birthday-filter-group' });
  const groupSelect = groupWrapper.createEl('select', { cls: 'birthday-filter-select' });

  function populateGroups(entryList: BirthdayEntry[]): void {
    // Extract unique non-empty groups
    const uniqueGroups = new Set<string>();
    for (const e of entryList) {
      if (e.group) uniqueGroups.add(e.group);
    }

    // Sort: groupOrder entries first, then alphabetical
    const sorted = [...uniqueGroups].sort((a, b) => {
      const ia = groupOrder.indexOf(a);
      const ib = groupOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    groupSelect.empty();
    groupSelect.createEl('option', { text: '全部分组', attr: { value: '' } });
    for (const g of sorted) {
      groupSelect.createEl('option', { text: g, attr: { value: g } });
    }
    groupSelect.value = state.selectedGroup;
  }

  populateGroups(entries);

  groupSelect.addEventListener('change', () => {
    state.selectedGroup = groupSelect.value;
    onFilterChange({ ...state });
  });

  // --- Month quick-filter buttons ---
  const monthWrapper = bar.createDiv({ cls: 'birthday-filter-months' });

  function createMonthBtn(label: string, value: 'this' | 'next'): HTMLButtonElement {
    const btn = monthWrapper.createEl('button', { cls: 'birthday-filter-month-btn', text: label });
    btn.addEventListener('click', () => {
      if (state.monthFilter === value) {
        state.monthFilter = '';
        btn.removeClass('is-active');
      } else {
        // Deactivate other month button
        const allBtns = monthWrapper.querySelectorAll('.birthday-filter-month-btn');
        allBtns.forEach((b) => b.removeClass('is-active'));
        state.monthFilter = value;
        btn.addClass('is-active');
      }
      onFilterChange({ ...state });
    });
    return btn;
  }

  const btnThis = createMonthBtn('本月', 'this');
  const btnNext = createMonthBtn('下月', 'next');
  if (state.monthFilter === 'this') btnThis.addClass('is-active');
  if (state.monthFilter === 'next') btnNext.addClass('is-active');

  return {
    getState: () => ({ ...state }),
    updateGroups: populateGroups,
  };
}
