import React from "react";

interface RoundedDashedBoxProps {
  children: React.ReactNode;
  radius?: number;
  strokeWidth?: number;
  dash?: number;
  gap?: number;
  className?: string;
}

const RoundedDashedBox: React.FC<RoundedDashedBoxProps> = ({
  children,
  radius = 16,
  strokeWidth = 4,
  dash = 10,
  gap = 8,
  className = "",
}) => {
  const dashArray = `${dash} ${gap}`;

  return (
    <div className={`relative inline-block ${className}`}>
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x={strokeWidth / 2}
          y={strokeWidth / 2}
          width={`calc(100% - ${strokeWidth}px)`}
          height={`calc(100% - ${strokeWidth}px)`}
          rx={radius}
          ry={radius}
          fill="none"
          stroke="white"
          strokeWidth={strokeWidth}
          strokeDasharray={dashArray}
          strokeDashoffset={dash / 2} // 🔥 KEY FIX
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="relative -z-10 px-4 py-3 rounded-2xl bg-[#2C3036]">
        {children}
      </div>
    </div>
  );
};

export default RoundedDashedBox;
