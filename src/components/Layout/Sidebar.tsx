import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, AlertTriangle, GraduationCap, Shield, FileText, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Empleados", href: "/empleados", icon: Users },
  { name: "Incidentes", href: "/incidentes", icon: AlertTriangle },
  { name: "Capacitaciones", href: "/capacitaciones", icon: GraduationCap },
  { name: "Seguridad Social", href: "/seguridad-social", icon: Shield },
  { name: "Documentos", href: "/documentos", icon: FileText },
];

export const Sidebar = () => {
  const { signOut } = useAuth();
  const { toast } = useToast();

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border">
      <div className="flex flex-col h-full">
        <div className="p-6 border-b border-sidebar-border">
          <h1 className="text-xl font-bold text-sidebar-foreground">
            SST Manager
          </h1>
          <p className="text-sm text-sidebar-foreground/70 mt-1">
            Gestión Integral
          </p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                  "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  isActive && "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                )
              }
            >
              <item.icon className="h-5 w-5" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-3">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={async () => {
              await signOut();
              toast({
                title: "Sesión cerrada",
                description: "Has cerrado sesión correctamente.",
              });
            }}
          >
            <LogOut className="h-5 w-5" />
            <span>Cerrar Sesión</span>
          </Button>
          <div className="text-xs text-sidebar-foreground/60">
            v1.0.0 - SST Manager
          </div>
        </div>
      </div>
    </aside>
  );
};
