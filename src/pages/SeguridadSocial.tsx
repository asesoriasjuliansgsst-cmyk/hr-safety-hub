import { AppLayout } from "@/components/Layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";

const SeguridadSocial = () => {
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Seguridad Social</h1>
          <p className="text-muted-foreground mt-1">
            Gestión de afiliaciones y aportes a seguridad social
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <Shield className="h-5 w-5" />
              Módulo en construcción
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Este módulo permitirá gestionar afiliaciones, pagos y aportes a seguridad social.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default SeguridadSocial;
