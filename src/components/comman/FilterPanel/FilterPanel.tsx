
'use client';
import { Zap } from 'lucide-react';
import type { ActiveFilters } from '@/components/hooks/useProductFilters';

export interface FilterOption {
  value: string;
  label: string;
  count?: number; // products left with this option (seller location, delivery speed)
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'checkbox' | 'radio' | 'range';
  options?: FilterOption[];
}

export const productFilters: FilterConfig[] = [
  { key: 'category', label: 'Category', type: 'checkbox', options: [] },
  {
    key: 'gender',
    label: 'Gender',
    type: 'checkbox',
    options: [
      { value: 'men', label: 'Men' },
      { value: 'women', label: 'Women' },
      { value: 'kids', label: 'Kids' },
    ],
  },
  { key: 'color', label: 'Color', type: 'checkbox', options: [] },
  { key: 'fabric', label: 'Fabric', type: 'checkbox', options: [] },
  { key: 'dialShape', label: 'Dial Shape', type: 'checkbox', options: [] },
  { key: 'size', label: 'Size', type: 'checkbox', options: [] },
  { key: 'price', label: 'Price', type: 'range' },
  {
    key: 'rating',
    label: 'Rating',
    type: 'checkbox',
    options: [
      { value: '4', label: '4★ & above' },
      { value: '3', label: '3★ & above' },
    ],
  },
  { key: 'kurtaFabric', label: 'Kurta Fabric', type: 'checkbox', options: [] },
  { key: 'dupattaColor', label: 'Dupatta Color', type: 'checkbox', options: [] },
  { key: 'combo', label: 'Combo', type: 'checkbox', options: [] },
  {
    key: 'discount',
    label: 'Discount',
    type: 'checkbox',
    options: [
      { value: '10', label: '10% and above' },
      { value: '20', label: '20% and above' },
      { value: '30', label: '30% and above' },
      { value: '50', label: '50% and above' },
    ],
  },
  {
    key: 'reversible',
    label: 'Reversible',
    type: 'checkbox',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
  },
  { key: 'usedFor', label: 'Used For', type: 'checkbox', options: [] },
  {
    key: 'smartcoins',
    label: 'Smart Coins',
    type: 'checkbox',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
  },
  { key: 'bodyMaterial', label: 'Body Material', type: 'checkbox', options: [] },
  { key: 'fitShape', label: 'Fit/ Shape', type: 'checkbox', options: [] },
  { key: 'bottomLength', label: 'Bottom Length', type: 'checkbox', options: [] },
  { key: 'brand', label: 'Brand', type: 'checkbox', options: [] },
  {
    key: 'waistRise',
    label: 'Waist Rise',
    type: 'checkbox',
    options: [
      { value: 'low', label: 'Low Rise' },
      { value: 'mid', label: 'Mid Rise' },
      { value: 'high', label: 'High Rise' },
    ],
  },
  { key: 'bottomStyle', label: 'Bottom Style', type: 'checkbox', options: [] },
  { key: 'border', label: 'Border', type: 'checkbox', options: [] },
];

interface FilterPanelProps {
  productCount?: number;
  filters: FilterConfig[];
  activeFilters: ActiveFilters;
  onFilterChange: (field: FilterConfig, value: string) => void;
  onClearAll: () => void;
}

export default function FilterPanel({ productCount, filters, activeFilters, onFilterChange, onClearAll }: FilterPanelProps) {
  return (
    <aside className="filter-panel-container catalog-panel" aria-label="Product filters">
      <div className="filter-panel-header">
        <div>
          <strong className="filter-panel-title">Filters</strong>
          {productCount != null && <span role="status" className="filter-panel-count">
            {productCount} {productCount === 1 ? 'Product' : 'Products'}
          </span>}
        </div>
        <button className="filter-panel-clear-btn" disabled={!Object.keys(activeFilters).length}
          onClick={onClearAll}>Clear all</button>
      </div>
      {filters.map(field => {
        const { key, label, type, options } = field;
        const values = activeFilters[key] ?? [];
        if (key === 'quick') return (
          <label key={key} className="catalog-quick">
            <Zap size={17} aria-hidden />{label}
            <input type="checkbox" checked={values.includes('yes')} onChange={() => onFilterChange(field, 'yes')} />
          </label>
        );
        return (
          <details key={key} className="filter-panel-group">
            <summary className="filter-panel-group-title">
              {label}{values.length > 0 && <span className="filter-toggle-count">{values.length}</span>}
            </summary>
            <div className="filter-panel-group-body">
              {type === 'range' ? (
                <div className="filter-panel-range">
                  {['min','max'].map(bound => (
                    <input key={bound} className="filter-panel-range-input" type="number" min={0}
                      step="any" aria-label={bound === 'min' ? 'Minimum price' : 'Maximum price'}
                      placeholder={bound === 'min' ? 'Min ₹' : 'Max ₹'}
                      value={values.find(v => v.startsWith(bound + ':'))?.slice(4) ?? ''}
                      onChange={e => onFilterChange(field, bound + ':' + e.target.value)} />
                  ))}
                </div>
              ) : productCount != null && !options?.length ? (
                <small>No options available</small>
              ) : options?.map(option => (
                <label key={option.value} className="filter-panel-option">
                  <input type={type} checked={values.includes(option.value)}
                    className="filter-panel-checkbox" onChange={() => onFilterChange(field, option.value)} />
                  {option.label}{option.count != null && <span className="filter-option-count"> ({option.count})</span>}
                </label>
              ))}
            </div>
          </details>
        );
      })}
    </aside>
  );
}
