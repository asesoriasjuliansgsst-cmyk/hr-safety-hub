import { AppLayout } from "@/components/Layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, AlertTriangle } from "lucide-react";

const Incidentes = () => {
  const incidentes = [
    { 
      id: 1, 
      tipo: "Caída", 
      empleado: "Juan Pérez", 
      fecha: "2025-11-12", 
      gravedad: "Leve",
      descripcion: "Resbalón en área de producción"
    },
    { 
      id: 2, 
      tipo: "Corte", 
      empleado: "María García", 
      fecha: "2025-11-10", 
      gravedad: "Moderado",
      descripcion: "Corte con herramienta en línea 2"
    },
    { 
      id: 3, 
      tipo: "Quemadura", 
      empleado: "Carlos López", 
      fecha: "2025-11-08", 
      gravedad: "Leve",
      descripcion: "Contacto con superficie caliente"
    },
    { 
      id: 4, 
      tipo: "Golpe", 
      empleado: "Ana Martínez", 
      fecha: "2025-11-05", 
      gravedad: "Grave",
      descripcion: "Impacto con maquinaria en movimiento"
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Incidentes y Accidentes</h1>
            <p className="text-muted-foreground mt-1">
              Registro y seguimiento de incidentes laborales
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Reportar Incidente
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {incidentes.map((incidente) => (
            <Card key={incidente.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className={`p-3 rounded-lg ${
                      incidente.gravedad === "Grave" 
                        ? "bg-destructive/10 text-destructive"
                        : incidente.gravedad === "Moderado"
                        ? "bg-warning/10 text-warning"
                        : "bg-success/10 text-success"
                    }`}>
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold text-foreground">{incidente.tipo}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs ${
                          incidente.gravedad === "Grave"
                            ? "bg-destructive/10 text-destructive"
                            : incidente.gravedad === "Moderado"
                            ? "bg-warning/10 text-warning"
                            : "bg-success/10 text-success"
                        }`}>
                          {incidente.gravedad}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{incidente.descripcion}</p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>Empleado: <span className="text-foreground font-medium">{incidente.empleado}</span></span>
                        <span>•</span>
                        <span>Fecha: <span className="text-foreground font-medium">{incidente.fecha}</span></span>
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    Ver detalles
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
};

export default Incidentes;
