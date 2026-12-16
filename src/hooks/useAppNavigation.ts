import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

/**
 * The venue detail is a sheet addressed by ?tempat=<id> on any screen, so the
 * back button (and Mac's back swipe) closes it naturally.
 */
export function useVenueSheet() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const openId = params.get('tempat');

  const open = useCallback(
    (id: string) => {
      const next = new URLSearchParams(params);
      next.set('tempat', id);
      navigate({ pathname: location.pathname, search: `?${next}` }, { state: { sheet: true } });
    },
    [params, navigate, location.pathname],
  );

  const close = useCallback(() => {
    if ((location.state as { sheet?: boolean } | null)?.sheet) {
      navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    next.delete('tempat');
    setParams(next, { replace: true });
  }, [location.state, navigate, params, setParams]);

  return { openId, open, close };
}

/** "Lihat di peta": go to the map focused on this venue. */
export function useShowOnMap() {
  const navigate = useNavigate();
  return useCallback((id: string) => navigate(`/peta?fokus=${encodeURIComponent(id)}`), [navigate]);
}
