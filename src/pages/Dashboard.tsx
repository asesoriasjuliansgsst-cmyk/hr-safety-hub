import { AppLayout } from "@/components/Layout/AppLayout";
import { StatCard } from "@/components/Dashboard/StatCard";
import { Users, AlertTriangle, GraduationCap, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Dashboard = () => {
  // Datos de ejemplo
  const recentIncidents = [
    { id: 1, tipo: "Caída", empleado: "Juan Pérez", fecha: "2025-11-12", gravedad: "Leve" },
    { id: 2, tipo: "Corte", empleado: "María García", fecha: "2025-11-10", gravedad: "Moderado" },
    { id: 3, tipo: "Quemadura", empleado: "Carlos López", fecha: "2025-11-08", gravedad: "Leve" },
  ];

  const upcomingTrainings = [
    { id: 1, titulo: "Uso de EPP", fecha: "2025-11-20", inscritos: 15 },
    { id: 2, titulo: "Primeros Auxilios", fecha: "2025-11-25", inscritos: 20 },
    { id: 3, titulo: "Manejo de Extintores", fecha: "2025-11-30", inscritos: 12 },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Vista general del sistema de gestión SST
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Empleados"
            value="248"
            icon={Users}
            trend={{ value: "+12 este mes", isPositive: true }}
            variant="default"
          />
          <StatCard
            title="Incidentes Activos"
            value="3"
            icon={AlertTriangle}
            trend={{ value: "-2 vs mes anterior", isPositive: true }}
            variant="warning"
          />
          <StatCard
            title="Capacitaciones"
            value="8"
            icon={GraduationCap}
            trend={{ value: "3 próximas", isPositive: true }}
            variant="success"
          />
          <StatCard
            title="Cumplimiento"
            value="94%"
            icon={TrendingUp}
            trend={{ value: "+3% este mes", isPositive: true }}
            variant="success"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Incidentes Recientes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentIncidents.map((incident) => (
                  <div key={incident.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                    <div className="space-y-1">
                      <p className="font-medium text-foreground">{incident.tipo}</p>
                      <p className="text-sm text-muted-foreground">{incident.empleado}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-sm text-muted-foreground">{incident.fecha}</p>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        incident.gravedad === "Leve" 
                          ? "bg-success/10 text-success" 
                          : "bg-warning/10 text-warning"
                      }`}>
                        {incident.gravedad}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Próximas Capacitaciones</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingTrainings.map((training) => (
                  <div key={training.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                    <div className="space-y-1">
                      <p className="font-medium text-foreground">{training.titulo}</p>
                      <p className="text-sm text-muted-foreground">{training.inscritos} inscritos</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-primary">{training.fecha}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
