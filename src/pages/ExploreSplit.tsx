import { JelajahiContent } from '../components/JelajahiContent';
import { MapPanel } from '../components/MapPanel';
import { useT } from '../i18n';

/** Mac / wide windows: list and map side by side, sharing one filter state. */
export default function ExploreSplit() {
  const t = useT();
  return (
    <div className="fixed inset-y-0 right-0 left-[88px] flex">
      <section className="w-[420px] shrink-0 overflow-y-auto overscroll-contain border-r hairline px-5 pt-6 pb-10" aria-label={t.map.listRegion}>
        <JelajahiContent filtersOpen />
      </section>
      <section className="relative min-w-0 flex-1" aria-label={t.map.heading}>
        <MapPanel showFilterButton={false} />
      </section>
    </div>
  );
}
