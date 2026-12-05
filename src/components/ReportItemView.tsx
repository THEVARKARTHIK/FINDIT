import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, PlusCircle } from 'lucide-react';
import {
  ITEM_CATEGORIES,
  type ItemCategory,
  type ItemType,
  type ReportItemInput,
  SCHEMA_LIMITS,
  validateReportItemInput,
} from '../types/hub';

interface ReportItemViewProps {
  initialType?: ItemType;
  onSubmit: (input: ReportItemInput) => Promise<void>;
  onCancel: () => void;
}

export function ReportItemView({
  initialType = 'lost',
  onSubmit,
  onCancel,
}: ReportItemViewProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [type, setType] = useState<ItemType>(initialType);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setType(initialType);
  }, [initialType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: ReportItemInput = {
      type,
      name,
      category,
      location,
      date,
      description,
    };

    const validationErrors = validateReportItemInput(input);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(input);
      setName('');
      setLocation('');
      setDescription('');
      setDate(today);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900 mb-1">
          Report a Lost or Found Item
        </h1>
        <p className="text-sm text-slate-600">
          Share accurate details so the community can match items quickly and safely.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="mb-6 p-3.5 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-950 leading-relaxed">
          <Lock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <span>
            Please avoid writing your personal phone number or email address inside the public
            description. Anyone claiming your item will send you a private claim request.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Lost or Found Selection */}
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">Report Type</span>
            <div className="grid grid-cols-2 gap-3 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setType('lost')}
                className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  type === 'lost'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                I Lost Something
              </button>
              <button
                type="button"
                onClick={() => setType('found')}
                className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  type === 'found'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                I Found Something
              </button>
            </div>
            {errors.type && <p className="mt-1 text-xs text-red-600">{errors.type}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="item-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Item Name
              </label>
              <input
                id="item-name"
                type="text"
                value={name}
                maxLength={SCHEMA_LIMITS.ITEM_NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Blue Hydro Flask Bottle"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="item-cat" className="block text-sm font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="item-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="item-loc" className="block text-sm font-medium text-slate-700 mb-1.5">
                Location
              </label>
              <input
                id="item-loc"
                type="text"
                value={location}
                maxLength={SCHEMA_LIMITS.LOCATION_MAX}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Science Lab 2nd Floor / Gate B"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.location && <p className="mt-1 text-xs text-red-600">{errors.location}</p>}
            </div>

            <div>
              <label htmlFor="item-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                Date {type === 'lost' ? 'Lost' : 'Found'}
              </label>
              <input
                id="item-date"
                type="date"
                value={date}
                max={today}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="item-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
              Short Description
            </label>
            <textarea
              id="item-desc"
              rows={4}
              value={description}
              maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Color, brand, distinct features, or where it was kept for safekeeping..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-between items-center mt-1">
              {errors.description ? (
                <p className="text-xs text-red-600">{errors.description}</p>
              ) : (
                <span className="text-xs text-slate-400">
                  Tip: Keep one secret detail unmentioned if you found an item so the owner can prove it.
                </span>
              )}
              <span className="text-xs text-slate-400 tabular-nums shrink-0 ml-2">
                {description.length}/{SCHEMA_LIMITS.DESCRIPTION_MAX}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-60 cursor-pointer ${
                type === 'found'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {type === 'found' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <PlusCircle className="w-4 h-4" />
              )}
              {submitting ? 'Submitting Report...' : `Submit ${type === 'lost' ? 'Lost' : 'Found'} Report`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
