import React from 'react';
import { EquationBuilderTab } from '@/components/math/EquationBuilderTab';

export const MathConverterView: React.FC = () => {
  return (
    <div className="h-full overflow-y-auto p-4 pb-24 sm:p-6 lg:p-8 animate-fx-fade-up">
      <div className="mx-auto max-w-5xl rounded-2xl border bg-card/85 p-5 shadow-sm sm:p-6">
        <EquationBuilderTab />
      </div>
    </div>
  );
};
