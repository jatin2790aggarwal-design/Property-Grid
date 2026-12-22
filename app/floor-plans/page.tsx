import React, { Suspense } from 'react';
import { FloorPlanViewer } from '@/components/FloorPlanViewer';

export default function FloorPlansPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-[1600px] mx-auto">
          <div className="h-[580px] bg-[#eff4ff] rounded-sm animate-pulse" />
        </div>
      }
    >
      <FloorPlanViewer />
    </Suspense>
  );
}
