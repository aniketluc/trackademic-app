import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, XCircle } from "lucide-react";
import { Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { AxiosError } from "axios";
import { useToast } from "@/components/ui/use-toast";
import { useEffect } from "react";

export const Route = createFileRoute("/verify-email")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    return {
      token: search.token as string | undefined,
    };
  },
  component: VerifyEmailComponent,
});

function VerifyEmailComponent() {
  const { token } = Route.useSearch();
  const { toast } = useToast();

  useEffect(() => {
    document.title = "Verify Email | Trackademic";
  }, []);

  const { isPending, isError, error, isSuccess } = useQuery({
    queryKey: ["verify-email", token],
    queryFn: async () => {
      console.log("[VerifyEmail] Starting verification for token:", token);
      if (!token) throw new Error("Verification token is missing");
      try {
        const response = await api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);
        console.log("[VerifyEmail] API Success:", response.data);
        return response.data;
      } catch (err) {
        console.error("[VerifyEmail] API Failed:", err);
        throw err;
      }
    },
    enabled: !!token,
    retry: false,
  });

  useEffect(() => {
    if (isSuccess) {
      toast({
        title: "Email Verified Successfully!",
        description: "Your account has been verified. You can now login.",
      });
    }
    if (isError) {
      toast({
        title: "Verification Failed",
        description: (error as AxiosError<{ message: string }>)?.response?.data?.message || "The verification link is invalid or has expired.",
        variant: "destructive",
      });
    }
  }, [isSuccess, isError, error, toast]);

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F8] p-8">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="flex justify-center">
            <XCircle className="size-16 text-red-500" />
          </div>
          <h2 className="text-3xl font-serif font-medium">Invalid Request</h2>
          <p className="text-muted-foreground">
            The verification token is missing from the URL. Please check your email link.
          </p>
          <Button asChild className="w-full">
            <Link to="/login" search={{ redirect: undefined }}>Return to Login</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9F9F8] dark:bg-zinc-950 p-8">
      <div className="max-w-md w-full text-center space-y-6">
        {isPending && (
          <>
            <div className="flex justify-center">
              <Loader size="lg" />
            </div>
            <h2 className="text-3xl font-serif font-medium">Verifying Credentials</h2>
            <p className="text-muted-foreground">
              Processing your institutional verification. Please wait...
            </p>
          </>
        )}

        {isSuccess && (
          <>
            <div className="flex justify-center">
              <CheckCircle2 className="size-16 text-green-600" />
            </div>
            <h2 className="text-3xl font-serif font-medium">Verification Successful</h2>
            <p className="text-muted-foreground">
              Your academic profile has been authenticated. You may now access the repository.
            </p>
            <Button asChild className="w-full">
              <Link to="/login" search={{ redirect: undefined }}>Proceed to Login</Link>
            </Button>
          </>
        )}

        {isError && (
          <>
            <div className="flex justify-center">
              <XCircle className="size-16 text-red-500" />
            </div>
            <h2 className="text-3xl font-serif font-medium">Verification Failed</h2>
            <p className="text-muted-foreground">
              {(error as AxiosError<{ message: string }>)?.response?.data?.message || "The verification link is invalid or has expired."}
            </p>
            <div className="space-y-3">
              <Button asChild className="w-full">
                <Link to="/register">Re-enlist Account</Link>
              </Button>
              <Button variant="ghost" asChild className="w-full">
                <Link to="/login" search={{ redirect: undefined }}>Return to Login</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
