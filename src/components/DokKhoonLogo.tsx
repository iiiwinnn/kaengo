import React from "react";

export function DokKhoonLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      {/* 5 golden petals of Dok Khoon */}
      <ellipse cx="32" cy="14" rx="9" ry="12" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <ellipse cx="49" cy="26" rx="9" ry="12" transform="rotate(72 49 26)" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <ellipse cx="43" cy="46" rx="9" ry="12" transform="rotate(144 43 46)" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <ellipse cx="21" cy="46" rx="9" ry="12" transform="rotate(-144 21 46)" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <ellipse cx="15" cy="26" rx="9" ry="12" transform="rotate(-72 15 26)" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="6" fill="#B45309" />
      <circle cx="32" cy="32" r="3" fill="#FEF08A" />
    </svg>
  );
}

export function DokKhoonBranch({ className = "w-28 h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 110" className={className} fill="none" aria-hidden="true">
      <path d="M135 5 Q95 25 65 15 Q35 8 15 25" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="85" cy="14" rx="10" ry="5" transform="rotate(-15 85 14)" fill="#22C55E" opacity="0.8" />
      <ellipse cx="110" cy="12" rx="12" ry="5" transform="rotate(10 110 12)" fill="#16A34A" opacity="0.8" />
      {/* Hanging golden flower cluster */}
      {[
        [75, 32, 8],
        [90, 40, 9],
        [78, 52, 8],
        [94, 58, 7],
        [82, 72, 7],
        [68, 42, 6],
        [105, 30, 8],
        [114, 46, 7],
        [104, 66, 6],
      ].map(([cx, cy, r], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r={r} fill="#FACC15" />
          <circle cx={cx - 1.5} cy={cy - 1.5} r={r * 0.45} fill="#FEF08A" />
        </g>
      ))}
    </svg>
  );
}
