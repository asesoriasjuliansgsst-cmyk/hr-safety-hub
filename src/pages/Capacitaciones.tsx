import { AppLayout } from "@/components/Layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, Users } from "lucide-react";

const Capacitaciones = () => {
  const capacitaciones = [
    { 
      id: 1, 
      titulo: "Uso de EPP", 
      fecha: "2025-11-20", 
      duracion: "4 horas",
      inscritos: 15,
      capacidad: 20,
      estado: "Programada"
    },
    { 
      id: 2, 
      titulo: "Primeros Auxilios", 
      fecha: "2025-11-25", 
      duracion: "8 horas",
      inscritos: 20,
      capacidad: 20,
      estado: "Cupo lleno"
    },
    { 
      id: 3, 
      titulo: "Manejo de Extintores", 
      fecha: "2025-11-30", 
      duracion: "3 horas",
      inscritos: 12,
      capacidad: 25,
      estado: "Programada"
    },
    { 
      id: 4, 
      titulo: "Trabajo en Alturas", 
      fecha: "2025-12-05", 
      duracion: "16 horas",
      inscritos: 8,
      capacidad: 15,
      estado: "Programada"
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Capacitaciones</h1>
            <p className="text-muted-foreground mt-1">
              Gestión de formación y entrenamiento en SST
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Nueva Capacitación
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {capacitaciones.map((capacitacion) => (
            <Card key={capacitacion.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-foreground">{capacitacion.titulo}</CardTitle>
                  <span className={`px-3 py-1 rounded-full text-xs ${
                    capacitacion.estado === "Cupo lleno"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-success/10 text-success"
                  }`}>
                    {capacitacion.estado}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">{capacitacion.fecha}</span>
                    <span className="text-muted-foreground">•</span>
                    <span className="text-muted-foreground">{capacitacion.duracion}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">
                      {capacitacion.inscritos} / {capacitacion.capacidad} participantes
                    </span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Cupos disponibles</span>
                    <span className="text-foreground font-medium">
                      {capacitacion.capacidad - capacitacion.inscritos}
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary rounded-full h-2 transition-all"
                      style={{ width: `${(capacitacion.inscritos / capacitacion.capacidad) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    Ver detalles
                  </Button>
                  <Button size="sm" className="flex-1" disabled={capacitacion.estado === "Cupo lleno"}>
                    Inscribir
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

export default Capacitaciones;
