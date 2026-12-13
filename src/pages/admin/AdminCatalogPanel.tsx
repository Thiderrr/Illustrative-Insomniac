import React, { useState } from 'react';
import { GitMerge, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { formatMoney } from '../../lib/currency';
import { dataService } from '../../services/dataService';
import type { Category, Product, ProductStatus, Tag } from '../../types';

interface AdminCatalogPanelProps {
  products: Product[];
  categories: Category[];
  tags: Tag[];
  onRefresh: () => Promise<void>;
}

export function AdminProductsPanel({
  products,
  categories,
  tags,
  onRefresh,
}: AdminCatalogPanelProps) {
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const startNew = () => {
    setEditing({
      title: '',
      slug: '',
      category_id: categories[0]?.id || '',
      short_description: '',
      description: '',
      price_php: 1500,
      price_usd: 28,
      deposit_percent: 50,
      included_revisions: 2,
      turnaround_days: 7,
      terms: '',
      status: 'draft',
      featured: false,
      seo_title: '',
      seo_description: '',
      cover_image_path: '',
      tag_ids: [],
    });
    setMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setMsg(null);
    try {
      await dataService.adminSaveProduct(editing);
      await onRefresh();
      setEditing(null);
      setMsg('Product saved.');
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRebuild = async () => {
    setBusy(true);
    try {
      const res = await dataService.adminTriggerRebuild();
      setMsg(
        res.triggered
          ? 'Netlify static rebuild triggered!'
          : `Rebuild skipped: ${res.reason || 'hook not set'}`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Commission Tiers ({products.length})</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={handleRebuild} className="btn-secondary text-xs">
            <RefreshCw className="h-4 w-4" /> Trigger Static Rebuild
          </button>
          <button type="button" onClick={startNew} className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> Add Commission Tier
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg bg-[var(--color-info-bg)] border border-[var(--color-info-border)] px-4 py-2.5 text-xs font-semibold text-[var(--color-info-text)]">
          {msg}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSave} className="card-surface p-5 sm:p-6 space-y-4 border-[var(--color-primary)]">
          <h3 className="text-lg font-bold">
            {editing.id ? `Edit: ${editing.title}` : 'New Commission Tier'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Title *</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Slug</label>
              <input
                type="text"
                value={editing.slug || ''}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="auto-generated-from-title"
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                value={editing.category_id || ''}
                onChange={(e) => setEditing({ ...editing, category_id: e.target.value })}
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select
                value={editing.status || 'draft'}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as ProductStatus })
                }
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Price PHP (₱) *</label>
              <input
                type="number"
                required
                min={0}
                value={editing.price_php ?? 0}
                onChange={(e) => setEditing({ ...editing, price_php: Number(e.target.value) })}
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Price USD ($) *</label>
              <input
                type="number"
                required
                min={0}
                value={editing.price_usd ?? 0}
                onChange={(e) => setEditing({ ...editing, price_usd: Number(e.target.value) })}
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Deposit %</label>
              <input
                type="number"
                min={10}
                max={100}
                value={editing.deposit_percent ?? 50}
                onChange={(e) =>
                  setEditing({ ...editing, deposit_percent: Number(e.target.value) })
                }
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Revisions</label>
                <input
                  type="number"
                  min={0}
                  value={editing.included_revisions ?? 2}
                  onChange={(e) =>
                    setEditing({ ...editing, included_revisions: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Turnaround (days)</label>
                <input
                  type="number"
                  min={1}
                  value={editing.turnaround_days ?? 7}
                  onChange={(e) =>
                    setEditing({ ...editing, turnaround_days: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Short Description</label>
              <input
                type="text"
                value={editing.short_description || ''}
                onChange={(e) =>
                  setEditing({ ...editing, short_description: e.target.value })
                }
                className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Full Description</label>
              <textarea
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-lg border border-[var(--color-soft)] bg-white p-3"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tags</label>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const selected = editing.tag_ids?.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        const cur = new Set(editing.tag_ids || []);
                        if (cur.has(t.id)) cur.delete(t.id);
                        else cur.add(t.id);
                        setEditing({ ...editing, tag_ids: Array.from(cur) });
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        selected
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-white border-[var(--color-soft)]'
                      }`}
                    >
                      #{t.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.featured)}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              Featured on Home Page
            </label>
          </div>

          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary text-xs">
              <Save className="h-4 w-4" /> Save Product
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((p) => {
          const cat = categories.find((c) => c.id === p.category_id);
          return (
            <div key={p.id} className="card-surface p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="chip-soft rounded-full px-2.5 py-0.5 text-xs font-bold uppercase">
                    {p.status}
                  </span>
                  <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
                    {cat?.name}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold">{p.title}</h3>
                <p className="text-xs text-[var(--color-ink-muted)]">{p.short_description}</p>
                <p className="mt-2 text-sm font-bold text-[var(--color-primary-deep)]">
                  {formatMoney(p.price_php, 'PHP')} · {formatMoney(p.price_usd, 'USD')} ({p.deposit_percent}% deposit)
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--color-soft)]">
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="btn-secondary text-xs"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dataService
                      .adminSaveProduct({
                        ...p,
                        status: p.status === 'published' ? 'draft' : 'published',
                      })
                      .then(onRefresh)
                  }
                  className="btn-secondary text-xs"
                >
                  {p.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dataService
                      .adminSaveProduct({ ...p, status: 'archived' })
                      .then(onRefresh)
                  }
                  className="btn-secondary text-xs"
                >
                  Archive
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminTaxonomyPanel({
  categories,
  tags,
  onRefresh,
}: {
  categories: Category[];
  tags: Tag[];
  onRefresh: () => Promise<void>;
}) {
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [tagName, setTagName] = useState('');
  const [mergeSource, setMergeSource] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleAddCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      await dataService.adminSaveCategory({
        name: catName,
        description: catDesc,
        sort_order: categories.length + 1,
      });
      setCatName('');
      setCatDesc('');
      await onRefresh();
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      await dataService.adminSaveTag({ name: tagName });
      setTagName('');
      await onRefresh();
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  const handleMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    try {
      await dataService.adminMergeTags(mergeSource, mergeTarget);
      setMsg('Tags merged successfully.');
      setMergeSource('');
      setMergeTarget('');
      await onRefresh();
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {err && (
        <div className="rounded-lg border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3 text-xs font-semibold text-[var(--color-error-text)]">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-xs font-semibold text-[var(--color-success-text)]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories */}
        <div className="card-surface p-5 space-y-4">
          <h2 className="text-lg font-bold">Categories</h2>
          <form onSubmit={handleAddCat} className="space-y-2">
            <input
              type="text"
              required
              placeholder="New category name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Description"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
            />
            <button type="submit" className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Add Category
            </button>
          </form>

          <ul className="space-y-2 text-sm">
            {categories.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-soft)] bg-white p-3"
              >
                <div>
                  <p className="font-bold">{c.name}</p>
                  <p className="text-xs text-[var(--color-ink-muted)]">/category/{c.slug} · Order {c.sort_order}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dataService
                      .adminDeleteCategory(c.id)
                      .then(onRefresh)
                      .catch((e) => setErr(e.message))
                  }
                  className="text-xs font-bold text-[var(--color-error-text)] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Tags + Merge */}
        <div className="card-surface p-5 space-y-4">
          <h2 className="text-lg font-bold">Tags & Merge</h2>
          <form onSubmit={handleAddTag} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="New tag name"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              className="flex-1 min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
            />
            <button type="submit" className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Add Tag
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-soft)] bg-white px-3 py-1 text-xs font-semibold"
              >
                #{t.name}
                <button
                  type="button"
                  aria-label={`Delete tag ${t.name}`}
                  onClick={() =>
                    dataService
                      .adminDeleteTag(t.id)
                      .then(onRefresh)
                      .catch((e) => setErr(e.message))
                  }
                  className="text-[var(--color-error-text)] cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleMerge} className="pt-3 border-t border-[var(--color-soft)] space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Merge Tag Into Target
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={mergeSource}
                onChange={(e) => setMergeSource(e.target.value)}
                required
                className="min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-2.5 text-xs"
              >
                <option value="">Source tag (will be removed)</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    #{t.name}
                  </option>
                ))}
              </select>
              <select
                value={mergeTarget}
                onChange={(e) => setMergeTarget(e.target.value)}
                required
                className="min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-2.5 text-xs"
              >
                <option value="">Target tag (kept)</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    #{t.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-secondary text-xs">
              <GitMerge className="h-4 w-4" /> Merge Tags
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
