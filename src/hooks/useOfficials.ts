"use client";

import { useState, useEffect } from 'react';
import { authService } from '@/services/authService';
import { OfficialsMap } from '@/types/auth';

let cachedOfficials: OfficialsMap | null = null;
let inflightPromise: Promise<OfficialsMap> | null = null;

export function invalidateOfficialsCache(): void {
  cachedOfficials = null;
  inflightPromise = null;
}

export function useOfficials(): { officials: OfficialsMap | null; isLoading: boolean } {
  const [officials, setOfficials] = useState<OfficialsMap | null>(cachedOfficials);
  const [isLoading, setIsLoading] = useState<boolean>(!cachedOfficials);

  useEffect(() => {
    if (cachedOfficials) {
      setOfficials(cachedOfficials);
      setIsLoading(false);
      return;
    }

    let active = true;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setIsLoading(false);
      return;
    }

    if (!inflightPromise) {
      inflightPromise = authService.getOfficials().finally(() => {
        inflightPromise = null;
      });
    }

    inflightPromise
      .then((data) => {
        cachedOfficials = data;
        if (active) {
          setOfficials(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { officials, isLoading };
}
