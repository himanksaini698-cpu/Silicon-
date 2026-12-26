import React from 'react';

/**
 * Pure white canvas layered with heavily blurred, slowly drifting
 * Gemini-inspired orbs (lime-cyan, electric blue, soft violet, pink).
 * Uses GPU-composited transform animations only to keep text crisp and smooth.
 */
export const GeminiBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-white"
    >
      {/* Lime-cyan top-left ambient orb */}
      <div
        className="orb-drift-a absolute -top-28 -left-24 h-[420px] w-[420px] rounded-full opacity-[0.34] blur-[95px] md:h-[520px] md:w-[520px]"
        style={{
          background:
            'radial-gradient(circle at 40% 40%, #a3e635 0%, #22d3ee 58%, rgba(255,255,255,0) 78%)',
        }}
      />

      {/* Electric blue upper-right ambient orb */}
      <div
        className="orb-drift-b absolute -top-16 -right-24 h-[380px] w-[380px] rounded-full opacity-[0.3] blur-[95px] md:h-[500px] md:w-[500px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #3b82f6 0%, #38bdf8 60%, rgba(255,255,255,0) 80%)',
        }}
      />

      {/* Soft violet center-left drifting orb */}
      <div
        className="orb-drift-c absolute bottom-24 -left-20 h-[360px] w-[360px] rounded-full opacity-[0.26] blur-[100px] md:h-[460px] md:w-[460px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #8b5cf6 0%, #c084fc 58%, rgba(255,255,255,0) 80%)',
        }}
      />

      {/* Pink bottom-right drifting orb */}
      <div
        className="orb-drift-d absolute -right-20 -bottom-24 h-[380px] w-[380px] rounded-full opacity-[0.28] blur-[100px] md:h-[480px] md:w-[480px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #ec4899 0%, #f472b6 56%, rgba(255,255,255,0) 80%)',
        }}
      />

      {/* Subtle white readability veil */}
      <div className="absolute inset-0 bg-white/35" />
    </div>
  );
};
