import { bouncy, newtonsCradle } from 'ldrs';

// Register components
if (typeof window !== 'undefined') {
  bouncy.register();
  newtonsCradle.register();
}

interface LoaderProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Loader({ className = "", size = "md" }: LoaderProps) {
  const sizes = {
    sm: "35",
    md: "45",
    lg: "60"
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-6 ${className}`}>
      {/* @ts-ignore */}
      <l-bouncy 
        size={sizes[size]}
        speed="1.75" 
        color="currentColor" 
      ></l-bouncy>
    </div>
  );
}

export function InlineLoader({ className = "", size = "30" }: { className?: string, size?: string }) {
    return (
        <div className={`flex items-center gap-2 ${className}`}>
             {/* @ts-ignore */}
             <l-newtons-cradle 
                size={size}
                speed="1.4" 
                color="currentColor" 
            ></l-newtons-cradle>
        </div>
    );
}
