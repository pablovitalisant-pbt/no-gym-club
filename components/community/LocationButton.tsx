'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';

const GHOST = 'border-input text-on-surface hover:bg-surface-700';

export default function LocationButton({
  onLocated,
}: {
  onLocated: (coords: { lat: number; lng: number }) => void;
}) {
  const t = useTranslations('community');
  const [state, setState] = useState<'idle' | 'loading' | 'denied' | 'ok'>('idle');

  function locate() {
    if (!navigator.geolocation) return setState('denied');
    setState('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onLocated({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setState('ok');
      },
      () => setState('denied'),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-xs">
      <Button variant="ghost" className={GHOST} onClick={locate} disabled={state === 'loading'}>
        {state === 'loading' ? t('locating') : t('useLocation')}
      </Button>
      {state === 'ok' && (
        <p role="status" className="text-label-sm text-success">
          {t('locationOk')}
        </p>
      )}
      {state === 'denied' && (
        <p role="status" className="text-label-sm text-on-surface-variant">
          {t('locationDenied')}
        </p>
      )}
    </div>
  );
}
