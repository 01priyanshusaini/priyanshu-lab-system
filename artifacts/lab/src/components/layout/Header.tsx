import { useTheme } from "next-themes";
import { Moon, Sun, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetCurrentUser } from "@workspace/api-client-react";

export function Header() {
  const { theme, setTheme } = useTheme();
  const { data: user } = useGetCurrentUser();

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-end gap-4 border-b bg-background/80 px-6 backdrop-blur-md no-print">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>

        <div className="flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 shadow-sm">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
            <User className="h-4 w-4 text-primary" />
          </div>
          <span className="text-sm font-medium">{user?.username || "Admin"}</span>
        </div>
      </div>
    </header>
  );
}