import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Pencil, Plus, RefreshCw, Send, Trash2, X } from 'lucide-react';
import { generateId } from '../lib/storage';
import { MenuCategory, MenuEntry } from '../types/order';

interface MenuDatabaseViewProps {
  entries: MenuEntry[];
  prefillCode?: string;
  onClearPrefill?: () => void;
  isPeerConnected: boolean;
  onSaveEntry: (entry: MenuEntry) => void;
  onDeleteEntry: (id: string) => void;
  onResetDefaults: () => void;
  onSyncMenuToPeer: () => void;
}

const PRESET_EMOJIS = [
  '⚡', '🧊', '🔥', '🌡️', '🌙', '💧', '🥛', '🥃', '📉',
  '🍯', '🌼', '🍮', '🌰', '🍫', '🍓', '🍋',
  '🌿', '🫧', '🥄', '🔹', '⭐', '❤️', '☕', '➕',
];

export const MenuDatabaseView: React.FC<MenuDatabaseViewProps> = ({
  entries,
  prefillCode = '',
  onClearPrefill,
  isPeerConnected,
  onSaveEntry,
  onDeleteEntry,
  onResetDefaults,
  onSyncMenuToPeer,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState(prefillCode);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('drink');
  const [emoji, setEmoji] = useState('');
  const [noMilk, setNoMilk] = useState(false);
  const [defaultMilk, setDefaultMilk] = useState('Full Cream');
  const [recipe, setRecipe] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [syncedNotice, setSyncedNotice] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [copiedExport, setCopiedExport] = useState(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const exportedJson = useMemo(() => JSON.stringify(entries, null, 2), [entries]);

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportedJson);
      setCopiedExport(true);
      window.setTimeout(() => setCopiedExport(false), 2000);
    } catch {
      setCopiedExport(false);
    }
  };

  useEffect(() => {
    if (prefillCode) {
      setEditingId(null);
      setCode(prefillCode);
    }
  }, [prefillCode]);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setCategory('drink');
    setEmoji('');
    setNoMilk(false);
    setDefaultMilk('Full Cream');
    setRecipe('');
    setError(null);
    if (onClearPrefill) onClearPrefill();
  };

  const handleStartEdit = (item: MenuEntry) => {
    setEditingId(item.id);
    setCode(item.code);
    setName(item.name);
    setCategory(item.category);
    setEmoji(item.emoji ?? '');
    const hasDefaultMilk = Boolean(item.defaultMilk && item.defaultMilk.trim().length > 0);
    setNoMilk(!hasDefaultMilk);
    setDefaultMilk(item.defaultMilk ?? '');
    setRecipe(item.recipe ?? '');
    setError(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    window.setTimeout(() => nameInputRef.current?.focus(), 60);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toLowerCase().replace(/\s+/g, '');
    const cleanName = name.trim();

    if (!cleanCode || !cleanName) {
      setError('Both code and display name are required.');
      return;
    }

    const conflict = entries.find(
      (m) =>
        m.code.toLowerCase() === cleanCode &&
        m.category === category &&
        m.id !== editingId
    );
    if (conflict) {
      setError(
        `Code "${cleanCode}" is already assigned to "${conflict.name}" in this category.`
      );
      return;
    }

    const existingEditing = editingId
      ? entries.find((m) => m.id === editingId)
      : undefined;

    const savedEntry: MenuEntry = {
      id: existingEditing?.id ?? generateId(),
      code: cleanCode,
      name: cleanName,
      category,
      emoji: emoji.trim(),
      defaultMilk: category === 'drink' ? (noMilk ? '' : defaultMilk.trim()) : undefined,
      recipe: category === 'drink' ? recipe.trim() : undefined,
      createdAt: existingEditing?.createdAt ?? Date.now(),
    };

    onSaveEntry(savedEntry);
    resetForm();
  };

  const groups: Array<{ category: MenuCategory; title: string }> = [
    { category: 'drink', title: 'Drinks & Recipes' },
    { category: 'milk', title: 'Milks' },
    { category: 'size', title: 'Sizes' },
    { category: 'syrup', title: 'Syrups' },
    { category: 'modifier', title: 'Modifiers' },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-white p-5">
        <div>
          <h1 className="font-display text-xl font-semibold text-[#1C1917]">
            Menu Database
          </h1>
          <p className="mt-0.5 text-xs text-[#6B645C]">
            Log and edit shorthand codes and recipes used by Screen A and Screen B.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPeerConnected && (
            <button
              type="button"
              onClick={() => {
                onSyncMenuToPeer();
                setSyncedNotice(true);
                window.setTimeout(() => setSyncedNotice(false), 2000);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{syncedNotice ? 'Menu Sent' : 'Sync Menu to Peer'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !showExport;
              setShowExport(next);
              if (next) {
                void handleCopyExport();
              }
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Menu</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onResetDefaults();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {showExport && (
        <div className="rounded-2xl border border-[#EA580C]/35 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#1C1917]">
                Export Current Menu
              </h2>
              <p className="text-xs text-[#6B645C]">
                Copy this menu data and paste it in chat to make your current items permanent defaults.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyExport}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C]"
              >
                {copiedExport ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedExport ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowExport(false)}
                aria-label="Close export"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <textarea
            readOnly
            value={exportedJson}
            onFocus={(e) => e.currentTarget.select()}
            rows={8}
            className="w-full rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] p-3 font-mono text-xs text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
          />
        </div>
      )}

      {/* Add / Edit Entry Form */}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className={`rounded-2xl border bg-white p-5 space-y-4 ${
          editingId ? 'border-[#EA580C]' : 'border-[#E5DEC9]'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#1C1917]">
            {editingId ? 'Edit Menu Item' : 'Log Code & Recipe'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-[#C25E4A]/30 bg-[#FDF3F1] p-3 text-xs text-[#8C3322]">
            {error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="menu-code" className="block text-xs font-medium text-[#6B645C]">
              Code
            </label>
            <input
              id="menu-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. mg"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 font-mono text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="menu-name" className="block text-xs font-medium text-[#6B645C]">
              Display Name
            </label>
            <input
              ref={nameInputRef}
              id="menu-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cappuccino"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="menu-cat" className="block text-xs font-medium text-[#6B645C]">
              Type
            </label>
            <select
              id="menu-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as MenuCategory)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            >
              <option value="drink">Drink / Recipe</option>
              <option value="milk">Milk</option>
              <option value="size">Size</option>
              <option value="syrup">Syrup</option>
              <option value="modifier">Modifier</option>
            </select>
          </div>
        </div>

        {category === 'drink' && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="menu-milk" className="block text-xs font-medium text-[#6B645C]">
                    Default Milk
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1C1917]">
                    <input
                      type="checkbox"
                      checked={noMilk}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setNoMilk(checked);
                        if (checked) {
                          setDefaultMilk('');
                        } else if (!defaultMilk.trim()) {
                          setDefaultMilk('Full Cream');
                        }
                      }}
                      className="h-4 w-4 rounded border-[#9C948A] accent-[#EA580C]"
                    />
                    <span>No milk</span>
                  </label>
                </div>
                <input
                  id="menu-milk"
                  type="text"
                  disabled={noMilk}
                  value={noMilk ? '' : defaultMilk}
                  onChange={(e) => setDefaultMilk(e.target.value)}
                  placeholder={noMilk ? 'No milk by default' : 'e.g. Full Cream'}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3EFE6] disabled:text-[#9C948A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="menu-recipe" className="block text-xs font-medium text-[#6B645C]">
                  Prep Recipe Notes (shown on Screen B)
                </label>
                <input
                  id="menu-recipe"
                  type="text"
                  value={recipe}
                  onChange={(e) => setRecipe(e.target.value)}
                  placeholder="e.g. Espresso shot, textured milk, cocoa dust"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Emoji Visual Aid Picker */}
        <div className="space-y-2 rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="menu-emoji" className="text-xs font-medium text-[#6B645C]">
              Visual Aid Emoji (optional)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="menu-emoji"
                type="text"
                maxLength={8}
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                placeholder="None"
                className="min-h-[36px] w-20 rounded-lg border border-[#E5DEC9] bg-white px-2 text-center text-base text-[#1C1917] placeholder:text-xs placeholder:text-[#9C948A] focus:border-[#EA580C] focus:outline-none"
              />
              {emoji && (
                <button
                  type="button"
                  onClick={() => setEmoji('')}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-[#E5DEC9] bg-white px-2.5 text-xs font-medium text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_EMOJIS.map((em) => {
              const selected = emoji === em;
              return (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji((prev) => (prev === em ? '' : em))}
                  aria-label={`Select emoji ${em}`}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-base transition-colors ${
                    selected
                      ? 'border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]'
                      : 'border-[#E5DEC9] bg-white hover:bg-[#F3EFE6]'
                  }`}
                >
                  {em}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#6B645C]">
            Changes saved here automatically update the button columns on Screen A.
          </p>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[#E5DEC9] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap"
            >
              {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{editingId ? 'Update Item' : 'Save to Menu'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Logged Entries */}
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((group) => {
          const items = entries.filter((e) => e.category === group.category);
          return (
            <section
              key={group.category}
              className="rounded-2xl border border-[#E5DEC9] bg-white p-4"
            >
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="font-display text-base font-semibold text-[#1C1917]">
                  {group.title}
                </h3>
                <span className="font-mono text-xs text-[#6B645C] tabular-nums">
                  {items.length}
                </span>
              </div>

              <div className="divide-y divide-[#E5DEC9]">
                {items.map((item) => {
                  const isBeingEdited = editingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 py-2.5 ${
                        isBeingEdited ? 'bg-[#FBF9F5] -mx-2 px-2 rounded-lg' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs font-semibold uppercase text-[#EA580C]">
                            {item.code}
                          </span>
                          {item.emoji && (
                            <span aria-hidden="true" className="text-sm leading-none">
                              {item.emoji}
                            </span>
                          )}
                          <span className="truncate text-sm font-medium text-[#1C1917]">
                            {item.name}
                          </span>
                        </div>
                        {(item.category === 'drink' || item.defaultMilk || item.recipe) && (
                          <p className="mt-0.5 truncate text-xs text-[#6B645C]">
                            {[
                              item.category === 'drink'
                                ? item.defaultMilk
                                  ? `Default: ${item.defaultMilk}`
                                  : 'No milk'
                                : item.defaultMilk
                                ? `Default: ${item.defaultMilk}`
                                : '',
                              item.recipe ?? '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg transition-colors ${
                            isBeingEdited
                              ? 'bg-[#EA580C] text-white'
                              : 'text-[#6B645C] hover:bg-[#F3EFE6] hover:text-[#1C1917]'
                          }`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingId === item.id) resetForm();
                            onDeleteEntry(item.id);
                          }}
                          aria-label={`Delete ${item.name}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#9C948A] hover:bg-[#FDF3F1] hover:text-[#8C3322]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
