import React, { Suspense } from 'react';
import { GeoMapExplorer } from '@/components/GeoMapExplorer';

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-[1600px] mx-auto">
          <div className="h-[600px] bg-[#eff4ff] rounded-sm animate-pulse" />
        </div>
      }
    >
      <GeoMapExplorer />
    </Suspense>
  );
}
