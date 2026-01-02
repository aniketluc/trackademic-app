import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldX, LogOut } from "lucide-react";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/deleted")({
  component: DeletedAccountPage,
});

function DeletedAccountPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Account Deleted | Trackademic";
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    queryClient.clear();
    navigate({ to: "/login", search: { redirect: undefined } });
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="flex justify-center">
          <div className="p-4 bg-red-50 rounded-full">
            <ShieldX size={48} className="text-red-600" />
          </div>
        </div>
        
        <div className="space-y-4">
          <h1 className="text-3xl font-serif font-bold italic text-zinc-900">
            Archive Access Revoked
          </h1>
          <p className="text-zinc-500 leading-relaxed font-medium">
            This investigator account has been removed from the Trackademic records. 
            Any associated research data has been archived or permanently deleted 
            in accordance with our security protocols.
          </p>
        </div>

        <div className="pt-4">
          <Button 
            variant="outline" 
            onClick={handleLogout}
            className="w-full h-12 border-zinc-200 hover:bg-zinc-50 font-bold uppercase tracking-widest text-[10px]"
          >
            <LogOut size={14} className="mr-2" />
            Sign Out of Archive
          </Button>
        </div>

        <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-tighter pt-8">
          Error_Code: 0x_ACCOUNT_TERMINATED
        </p>
      </div>
    </div>
  );
}
