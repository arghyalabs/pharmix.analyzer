import React from 'react';
import RepurposeExplorer from '../components/RepurposeExplorer';

export default function RepurposePage({ predefinedDrug, predefinedDisease }: { predefinedDrug?: string; predefinedDisease?: string }) {
  return (
    <div className="w-full h-full bg-[#07090c] overflow-y-auto scrollbar-thin">
      <RepurposeExplorer predefinedDrug={predefinedDrug} predefinedDisease={predefinedDisease} />
    </div>
  );
}
