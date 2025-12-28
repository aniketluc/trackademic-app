import { AnimatePresence, motion } from "motion/react";

export function RollingNumber({
  value,
  direction,
}: {
  value: number;
  direction: "up" | "down";
}) {
  return (
    <div className="flex">
      {value
        .toString()
        .split("")
        .map((digit, i) => (
          <AnimatedDigit key={i} digit={digit} direction={direction} />
        ))}
    </div>
  );
}

function AnimatedDigit({
  digit,
  direction,
}: {
  digit: string;
  direction: "up" | "down";
}) {
  return (
    <div className="relative h-[14px] w-[8px] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={digit}
          initial={{ y: direction === "up" ? 14 : -14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: direction === "up" ? -14 : 14, opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 30,
            mass: 0.8,
          }}
          className="absolute inset-0 flex items-center justify-center text-[11px] font-bold leading-none text-zinc-600 tabular-nums"
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
