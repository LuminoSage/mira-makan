// "Tambah tempat favoritmu" (spec F5, acceptance §8.8): name + a pin she drops
// herself are required; everything else is optional.

import { ArrowLeft, Check, Crosshair, MapPin, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ChipGroup, MultiChips, type ChipOption } from '../components/Chips';
import { EmptyState } from '../components/EmptyState';
import { CabeNgantuk } from '../components/Illustrations';
import { PinPicker, type PinPickerHandle } from '../components/PinPicker';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import { assignArea } from '../lib/areas';
import {
  CATATAN_MAX,
  createPlace,
  NAME_MAX,
  placeToInput,
  updatePlace,
  validatePlaceInput,
  type PlaceInput,
} from '../lib/places';
import areasJson from '../data/areas.json';
import { HARGA, JENIS, MASAKAN, RASA, type AreaGeometry, type Harga, type Jenis, type Masakan, type Rasa } from '../lib/types';
import { usePlaces } from '../state/AppData';
import { useUi } from '../state/Ui';
import { manifest } from '../state/Venues';

// Only this screen needs the area geometry (to label a freshly dropped pin),
// so it lives in this lazily loaded chunk rather than the main bundle.
const areaGeometry = areasJson as unknown as AreaGeometry;

const EMPTY: PlaceInput = { name: '', pin: null, jenis: null, masakan: [], rasa: [], harga: null, catatan: '' };

export default function TempatForm() {
  const t = useT();
  const { id } = useParams();
  const { places, add, update, remove } = usePlaces();
  const editing = id ? places.find((p) => p.venue.id === id) : undefined;
  const navigate = useNavigate();
  const { toast } = useUi();
  const reduced = usePrefersReducedMotion();
  const [input, setInput] = useState<PlaceInput>(() => (editing ? placeToInput(editing) : EMPTY));
  const [submitted, setSubmitted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [locating, setLocating] = useState(false);
  const picker = useRef<PinPickerHandle | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const opts = useMemo(
    () => ({
      jenis: JENIS.map((j): ChipOption<Jenis> => ({ value: j, label: t.labels.jenis[j] })),
      harga: HARGA.map((h): ChipOption<Harga> => ({ value: h, label: t.labels.harga[h] })),
      masakan: MASAKAN.map((m): ChipOption<Masakan> => ({ value: m, label: t.labels.masakanPanjang[m] })),
      rasa: RASA.map((r): ChipOption<Rasa> => ({ value: r, label: t.labels.rasa[r] })),
    }),
    [t],
  );

  if (id && !editing) {
    return (
      <EmptyState
        art={<CabeNgantuk className="w-full" />}
        title={t.common.notFoundTitle}
        body={t.form.notFoundBody}
        action={
          <Link to="/tersimpan?tab=mira" className="press inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-on-primary">
            {t.form.backToSaved}
          </Link>
        }
      />
    );
  }

  const errors = validatePlaceInput(input, t.form.errors);
  const area = input.pin ? assignArea(input.pin.lat, input.pin.lng, areaGeometry) : null;
  const set = <K extends keyof PlaceInput>(key: K, value: PlaceInput[K]) => setInput((i) => ({ ...i, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.name) {
      nameRef.current?.focus();
      return;
    }
    if (errors.pin) {
      pinRef.current?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (editing) {
      update(updatePlace(editing, input, areaGeometry));
      toast(t.form.toastSaved);
    } else {
      add(createPlace(input, areaGeometry));
      toast(t.form.toastAdded(input.name.trim()));
    }
    navigate('/tersimpan?tab=mira');
  };

  const centerOnMe = () => {
    if (!('geolocation' in navigator)) {
      toast(t.form.noGeolocation, 'info');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        picker.current?.centerOn(pos.coords.latitude, pos.coords.longitude);
        toast(t.form.centered, 'info');
      },
      () => {
        setLocating(false);
        picker.current?.centerOn(manifest.campus.lat, manifest.campus.lng);
        toast(t.form.geoFailed, 'info');
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div>
        <Link
          to="/tersimpan?tab=mira"
          className="press -ml-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-ink-2 hover:text-ink"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          {t.form.back}
        </Link>
        <h1 className="mt-1 font-display text-[30px] leading-tight font-semibold text-ink">
          {editing ? t.form.titleEdit : t.form.titleAdd}
        </h1>
        <p className="text-[15px] text-ink-2">{t.form.required}</p>
      </div>

      <div>
        <label htmlFor="nama-tempat" className="text-[15px] font-semibold text-ink">
          {t.form.name}
        </label>
        <input
          ref={nameRef}
          id="nama-tempat"
          type="text"
          value={input.name}
          maxLength={NAME_MAX}
          autoComplete="off"
          onChange={(e) => set('name', e.target.value)}
          aria-invalid={submitted && Boolean(errors.name)}
          aria-describedby={submitted && errors.name ? 'nama-error' : undefined}
          placeholder={t.form.namePlaceholder}
          className={`mt-1 h-12 w-full rounded-2xl border bg-surface px-4 text-[16px] text-ink placeholder:text-ink-2/70 ${
            submitted && errors.name ? 'border-danger' : 'hairline'
          }`}
        />
        {submitted && errors.name && (
          <p id="nama-error" className="mt-1.5 text-sm font-medium text-danger">
            {errors.name}
          </p>
        )}
      </div>

      <div ref={pinRef}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-ink" id="label-pin">
            {t.form.pin}
          </p>
          <button
            type="button"
            onClick={centerOnMe}
            disabled={locating}
            className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary-ink hover:bg-primary-soft"
          >
            <Crosshair size={16} aria-hidden="true" />
            {t.form.centerOnMe}
          </button>
        </div>
        <p className="mb-2 text-sm text-ink-2">{t.form.pinHelp}</p>
        <PinPicker
          pin={input.pin}
          onChange={(pin) => set('pin', pin)}
          center={[manifest.campus.lat, manifest.campus.lng]}
          handleRef={picker}
          reducedMotion={reduced}
          labels={{ region: t.form.pickerLabel, pinTitle: t.form.pinTitle, pinAlt: t.form.pinAlt }}
        />
        <p
          className={`mt-2 flex items-center gap-1.5 text-sm ${
            input.pin ? 'font-semibold text-sage-ink' : submitted ? 'font-medium text-danger' : 'text-ink-2'
          }`}
          aria-live="polite"
          data-testid="pin-status"
        >
          {input.pin ? <Check size={16} aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />}
          {input.pin ? t.form.pinSet(area ? t.labels.area[area] : null) : submitted ? errors.pin : t.form.noPin}
        </p>
      </div>

      <details className="group rounded-[20px] border hairline bg-surface p-4" open={Boolean(editing)}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-semibold text-ink">
          {t.form.extra}
          <span className="text-sm font-normal text-ink-2 group-open:hidden">{t.form.extraHint}</span>
        </summary>
        <div className="mt-3 space-y-4">
          <ChipGroup label={t.filters.jenis} options={opts.jenis} value={input.jenis} onChange={(v) => set('jenis', v)} allLabel={t.form.notSure} />
          <MultiChips label={t.filters.masakan} options={opts.masakan} values={input.masakan} onChange={(v) => set('masakan', v)} />
          <MultiChips label={t.filters.rasa} options={opts.rasa} values={input.rasa} onChange={(v) => set('rasa', v)} />
          <ChipGroup label={t.filters.harga} options={opts.harga} value={input.harga} onChange={(v) => set('harga', v)} allLabel={t.form.notSure} />
          <label className="block">
            <span className="text-[15px] font-semibold text-ink">{t.form.note}</span>
            <textarea
              value={input.catatan}
              maxLength={CATATAN_MAX}
              rows={3}
              onChange={(e) => set('catatan', e.target.value)}
              placeholder={t.form.notePlaceholder}
              className="mt-1 w-full resize-y rounded-2xl border hairline bg-surface px-3 py-2 text-[16px] text-ink placeholder:text-ink-2/70"
            />
          </label>
        </div>
      </details>

      <div className="flex flex-col gap-3">
        <button type="submit" className="squishy inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-bold text-on-primary shadow-card">
          <Check size={18} aria-hidden="true" />
          {editing ? t.form.saveEdit : t.form.saveNew}
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                return;
              }
              remove(editing.venue.id);
              toast(t.form.toastDeleted, 'info');
              navigate('/tersimpan?tab=mira');
            }}
            className={`press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-5 font-semibold ${
              confirmDelete ? 'border-danger bg-danger text-surface' : 'border-danger/50 text-danger hover:bg-danger/10'
            }`}
          >
            <Trash2 size={18} aria-hidden="true" />
            {confirmDelete ? t.form.confirmDelete : t.form.delete}
          </button>
        )}
      </div>
    </form>
  );
}
