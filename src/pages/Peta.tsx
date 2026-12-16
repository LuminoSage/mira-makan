import { MapPanel } from '../components/MapPanel';
import { useT } from '../i18n';

/** Full-screen map on phones; it stops above the tab bar so the OSM attribution stays visible. */
export default function Peta() {
  const t = useT();
  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))]">
      <h1 className="sr-only">{t.map.heading}</h1>
      <MapPanel showFilterButton />
    </div>
  );
}
