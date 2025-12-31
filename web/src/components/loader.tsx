import { motion } from "motion/react";

interface LoaderProps {
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Loader({ label = "Accessing Archive...", className = "", size = "md" }: LoaderProps) {
  const sizeClasses = {
    sm: "size-8",
    md: "size-12",
    lg: "size-16"
  };

  const iconSizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-4xl"
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-6 ${className}`}>
      <div className="relative">
        {/* Animated Background Rings */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.3, 0.1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className={`${sizeClasses[size]} absolute inset-0 bg-zinc-900 rounded-md`}
        />
        
        {/* The Sigma Container */}
        <motion.div
          initial={{ y: 0 }}
          animate={{ y: [-2, 2, -2] }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className={`${sizeClasses[size]} bg-zinc-900 flex items-center justify-center rounded-md shadow-xl relative z-10 border border-zinc-800`}
        >
          <span className={`${iconSizes[size]} text-white font-serif italic select-none`}>Σ</span>
          
          {/* Scanning Line Effect */}
          <motion.div
            initial={{ top: "10%" }}
            animate={{ top: ["10%", "85%", "10%"] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "linear"
            }}
            className="absolute left-1 right-1 h-[1px] bg-emerald-400/50 shadow-[0_0_8px_rgba(52,211,153,0.5)] z-20"
          />
        </motion.div>
      </div>

      {label && (
        <div className="flex flex-col items-center gap-1">
          <motion.p
            initial={{ opacity: 0.4 }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-[10px] uppercase font-black tracking-[0.3em] text-zinc-500"
          >
            {label}
          </motion.p>
          <div className="w-24 h-[1px] bg-zinc-200 overflow-hidden relative">
            <motion.div
              initial={{ left: "-100%" }}
              animate={{ left: "100%" }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-0 bottom-0 w-1/2 bg-zinc-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function InlineLoader({ className = "" }: { className?: string }) {
    return (
        <div className={`flex items-center gap-2 ${className}`}>
            <div className="size-5 bg-zinc-900 flex items-center justify-center rounded-sm">
                <span className="text-[10px] text-white font-serif italic">Σ</span>
            </div>
            <motion.div 
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="flex gap-1"
            >
                <div className="size-1 bg-zinc-400 rounded-full" />
                <div className="size-1 bg-zinc-400 rounded-full" />
                <div className="size-1 bg-zinc-400 rounded-full" />
            </motion.div>
        </div>
    );
}
