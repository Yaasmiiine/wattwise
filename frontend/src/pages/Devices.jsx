import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useApi } from '../utils/useApi.js';
import { Card, Modal, PageState, SeverityBadge, WithStrong } from '../components/ui.jsx';
import { CATEGORIES, categoryLabel, fmtDh, fmtKwh, fmtNum, pct } from '../utils/format.js';

const EMPTY = { name: '', category: 'other', room: '', powerW: '', hoursPerDay: '', standbyW: '0' };

export default function Devices() {
  const { t, lang } = useI18n();
  const { data, loading, error, reload } = useApi(() => api.devices(), []);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState('kwh');
  const [editing, setEditing] = useState(null); // null | 'new' | device
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState('');

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const devices = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.devices
      .filter((d) => (cat === 'all' || d.category === cat) && (!q || `${d.name} ${d.room}`.toLowerCase().includes(q)))
      .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name, lang) : sort === 'power' ? b.powerW - a.powerW : b.kwh30d - a.kwh30d));
  }, [data, query, cat, sort, lang]);

  return (
    <PageState loading={loading && !data} error={error} onRetry={reload}>
      {data && (
        <div className="stack">
          <div className="kpi-row kpi-row-3">
            <div className="kpi">
              <span className="kpi-label">{t('dev.kpi.count')}</span>
              <strong className="kpi-value">{data.devices.length}</strong>
              <span className="kpi-sub">{t('dev.kpi.countSub')}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">{t('dev.kpi.kwh')}</span>
              <strong className="kpi-value">{fmtKwh(data.total30d, 0)}</strong>
              <span className="kpi-sub">{t('dev.kpi.kwhSub')}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">{t('dev.kpi.cost')}</span>
              <strong className="kpi-value">{fmtDh(data.cost30d)}</strong>
              <span className="kpi-sub">{t('dev.kpi.costSub')}</span>
            </div>
          </div>

          <Card
            title={t('dev.title')}
            subtitle={t('dev.sub')}
            actions={
              <button className="btn btn-primary" onClick={() => setEditing('new')}>
                <Plus size={16} /> {t('dev.add')}
              </button>
            }
          >
            <div className="filters">
              <label className="search">
                <Search size={16} aria-hidden="true" />
                <input placeholder={t('dev.search')} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t('dev.searchLabel')} />
              </label>
              <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('dev.filterCat')}>
                <option value="all">{t('dev.allCats')}</option>
                {CATEGORIES.map((k) => (
                  <option key={k} value={k}>
                    {categoryLabel(k)}
                  </option>
                ))}
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('dev.sortLabel')}>
                <option value="kwh">{t('dev.sort.kwh')}</option>
                <option value="power">{t('dev.sort.power')}</option>
                <option value="name">{t('dev.sort.name')}</option>
              </select>
            </div>

            {devices.length === 0 ? (
              <p className="muted empty">{t('dev.empty')}</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('dev.col.device')}</th>
                      <th>{t('dev.col.category')}</th>
                      <th className="num">{t('dev.col.power')}</th>
                      <th className="num">{t('dev.col.usage')}</th>
                      <th className="num">{t('dev.col.standby')}</th>
                      <th className="num">{t('dev.col.kwh')}</th>
                      <th className="num">{t('dev.col.cost')}</th>
                      <th>{t('dev.col.share')}</th>
                      <th aria-label={t('dev.col.actions')} />
                    </tr>
                  </thead>
                  <tbody>
                    {devices.map((d) => (
                      <tr key={d.id}>
                        <td data-label={t('dev.col.device')} data-main="true">
                          <div className="dev-name">
                            <strong>{d.name}</strong>
                            <span className="muted small">{d.room || '—'}</span>
                            {d.anomaly && <SeverityBadge severity={d.anomaly.severity} />}
                          </div>
                        </td>
                        <td data-label={t('dev.col.category')}>{categoryLabel(d.category)}</td>
                        <td data-label={t('dev.col.power')} className="num">
                          {fmtNum(d.powerW, 0)} W
                        </td>
                        <td data-label={t('dev.col.usage')} className="num">
                          {fmtNum(d.hoursPerDay, 2)} {t('dev.hPerDay')}
                        </td>
                        <td data-label={t('dev.col.standby')} className="num">
                          {fmtNum(d.standbyW, 0)} W
                        </td>
                        <td data-label={t('dev.col.kwh')} className="num">
                          <strong>{fmtNum(d.kwh30d, 1)}</strong>
                        </td>
                        <td data-label={t('dev.col.cost')} className="num">
                          {fmtDh(d.cost30d)}
                        </td>
                        <td data-label={t('dev.col.share')}>
                          <div className="share">
                            <span className="share-bar">
                              <span style={{ width: `${Math.min(100, d.share)}%` }} className={d.anomaly ? 'warn' : ''} />
                            </span>
                            <span className="small">{pct(d.share)}</span>
                          </div>
                        </td>
                        <td className="actions">
                          <button className="icon-btn" onClick={() => setEditing(d)} aria-label={t('dev.edit', { name: d.name })}>
                            <Pencil size={16} />
                          </button>
                          <button className="icon-btn danger" onClick={() => setDeleting(d)} aria-label={t('dev.delete', { name: d.name })}>
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {editing && (
        <DeviceForm
          device={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            flash(msg);
            reload(true);
          }}
        />
      )}

      {deleting && (
        <ConfirmDelete
          device={deleting}
          onClose={() => setDeleting(null)}
          onDone={() => {
            setDeleting(null);
            flash(t('dev.toast.deleted'));
            reload(true);
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </PageState>
  );
}

function DeviceForm({ device, onClose, onSaved }) {
  const { t } = useI18n();
  const initial = device
    ? { name: device.name, category: device.category, room: device.room || '', powerW: String(device.powerW), hoursPerDay: String(device.hoursPerDay), standbyW: String(device.standbyW || 0) }
    : EMPTY;
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const p = Number(form.powerW) || 0;
  const h = Math.min(24, Number(form.hoursPerDay) || 0);
  const s = Number(form.standbyW) || 0;
  const estKwhDay = (p * h + s * (24 - h)) / 1000;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = t('dev.v.name');
    if (!(p >= 1 && p <= 10000)) errs.powerW = t('dev.v.power');
    if (form.hoursPerDay === '' || !(Number(form.hoursPerDay) >= 0 && Number(form.hoursPerDay) <= 24)) errs.hoursPerDay = t('dev.v.usage');
    if (!(s >= 0 && s <= 200)) errs.standbyW = t('dev.v.standby');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = { name: form.name.trim(), category: form.category, room: form.room.trim(), powerW: p, hoursPerDay: Number(form.hoursPerDay), standbyW: s };
    if (device) {
      // Nom et pièce non modifiés : on ne les renvoie pas, pour garder leur traduction automatique.
      if (form.name === initial.name) delete payload.name;
      if (form.room === initial.room) delete payload.room;
    }
    setBusy(true);
    setError('');
    try {
      if (device) await api.updateDevice(device.id, payload);
      else await api.createDevice(payload);
      onSaved(device ? t('dev.toast.edited') : t('dev.toast.added'));
    } catch (err) {
      setError(err.message);
      setErrors(err.details || {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={device ? t('dev.form.editTitle') : t('dev.form.addTitle')} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>{t('dev.form.name')}</span>
          <input value={form.name} onChange={set('name')} placeholder={t('dev.form.namePh')} maxLength={60} aria-invalid={!!errors.name} />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <div className="form-row">
          <label className="field">
            <span>{t('dev.form.category')}</span>
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map((k) => (
                <option key={k} value={k}>
                  {categoryLabel(k)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('dev.form.room')}</span>
            <input value={form.room} onChange={set('room')} placeholder={t('dev.form.roomPh')} maxLength={40} />
          </label>
        </div>
        <div className="form-row form-row-3">
          <label className="field">
            <span>{t('dev.form.power')}</span>
            <input type="number" inputMode="decimal" min="1" max="10000" value={form.powerW} onChange={set('powerW')} aria-invalid={!!errors.powerW} />
            {errors.powerW && <small className="field-error">{errors.powerW}</small>}
          </label>
          <label className="field">
            <span>{t('dev.form.usage')}</span>
            <input type="number" inputMode="decimal" min="0" max="24" step="0.1" value={form.hoursPerDay} onChange={set('hoursPerDay')} aria-invalid={!!errors.hoursPerDay} />
            {errors.hoursPerDay && <small className="field-error">{errors.hoursPerDay}</small>}
          </label>
          <label className="field">
            <span>{t('dev.form.standby')}</span>
            <input type="number" inputMode="decimal" min="0" max="200" value={form.standbyW} onChange={set('standbyW')} aria-invalid={!!errors.standbyW} />
            {errors.standbyW && <small className="field-error">{errors.standbyW}</small>}
          </label>
        </div>
        <p className="estimate">{t('dev.form.estimate', { day: fmtKwh(estKwhDay, 2), month: fmtKwh(estKwhDay * 30, 0) })}</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t('dev.form.cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? t('dev.form.saving') : device ? t('dev.form.save') : t('dev.form.add')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ConfirmDelete({ device, onClose, onDone }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    try {
      await api.deleteDevice(device.id);
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Modal title={t('dev.del.title')} onClose={onClose} width={440}>
      <p>
        <WithStrong text={t('dev.del.text')} value={device.name} />
      </p>
      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>
          {t('dev.form.cancel')}
        </button>
        <button className="btn btn-danger" onClick={confirm} disabled={busy}>
          {busy ? t('dev.del.deleting') : t('dev.del.confirm')}
        </button>
      </div>
    </Modal>
  );
}
