import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Setup the api client token getter
    setAuthTokenGetter(() => {
      return localStorage.getItem("lab_auth_token");
    });

    const token = localStorage.getItem("lab_auth_token");
    if (!token && location !== "/login") {
      setLocation("/login");
    }
    setIsChecking(false);
  }, [location, setLocation]);

  if (isChecking) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
