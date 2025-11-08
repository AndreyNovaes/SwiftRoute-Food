'use client';

/**
 * TestModeInitializer - Detecta test_mode na URL e ativa o modo de teste
 */

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useOrderStore } from '@/store/orderStore';

export default function TestModeInitializer() {
  const searchParams = useSearchParams();
  const { setTestMode, testMode } = useOrderStore();

  useEffect(() => {
    const testModeParam = searchParams.get('test_mode');

    if (testModeParam === 'true' && !testMode.enabled) {
      setTestMode({
        enabled: true,
        mockGeoLocation: true,
        acceleratedTime: false,
        timeMultiplier: 1,
        demandFactor: 1.0,
        trafficFactor: 1.0,
      });

      console.log('🧪 TEST MODE ACTIVATED');
      console.log('Use the geo-mock-panel to control locations');
    }
  }, [searchParams, setTestMode, testMode.enabled]);

  return null;
}
