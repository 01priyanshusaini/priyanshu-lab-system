import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Users, 
  FlaskConical, 
  ClipboardList, 
  ReceiptText, 
  FileText, 
  Settings, 
  DatabaseBackup,
  LogOut
} from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/tests", label: "Test Catalog", icon: FlaskConical },
  { href: "/visits", label: "Visits", icon: ClipboardList },
  { href: "/bills", label: "Billing", icon: ReceiptText },
  { href: "/reports", label: "Reports", icon: FileText },
];

const SETTINGS_ITEMS = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/backup", label: "Backup & Restore", icon: DatabaseBackup },
];

export function Sidebar() {
  const [location] = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("lab_auth_token");
    window.location.href = "/login";
  };

  const NavLink = ({ href, label, icon: Icon }: any) => {
    const isActive = location === href || (href !== "/" && location.startsWith(href));
    
    return (
      <Link href={href}>
        <div className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all cursor-pointer",
          isActive 
            ? "bg-primary/10 text-primary hover:bg-primary/20" 
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}>
          <Icon className="h-4 w-4" />
          {label}
        </div>
      </Link>
    );
  };

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card/50 backdrop-blur-xl no-print">
      <div className="p-6">
        <Link href="/">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <FlaskConical className="h-5 w-5" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight text-foreground">PathLab<span className="text-primary">Pro</span></span>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-2 px-4">
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </nav>

        <div className="mt-8">
          <h4 className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            System
          </h4>
          <nav className="flex flex-col gap-1">
            {SETTINGS_ITEMS.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </nav>
        </div>
      </div>

      <div className="p-4 mt-auto border-t">
        <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  );
}