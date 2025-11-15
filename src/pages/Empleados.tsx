import { AppLayout } from "@/components/Layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const Empleados = () => {
  const empleados = [
    { id: 1, nombre: "Juan Pérez", cargo: "Operario", departamento: "Producción", estado: "Activo" },
    { id: 2, nombre: "María García", cargo: "Supervisora", departamento: "Calidad", estado: "Activo" },
    { id: 3, nombre: "Carlos López", cargo: "Técnico", departamento: "Mantenimiento", estado: "Activo" },
    { id: 4, nombre: "Ana Martínez", cargo: "Coordinadora", departamento: "SST", estado: "Activo" },
    { id: 5, nombre: "Luis Rodríguez", cargo: "Operario", departamento: "Producción", estado: "Activo" },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Empleados</h1>
            <p className="text-muted-foreground mt-1">
              Gestión de personal y recursos humanos
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Nuevo Empleado
          </Button>
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Buscar empleados..." 
                  className="pl-10"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Nombre</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Cargo</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Departamento</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Estado</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {empleados.map((empleado) => (
                    <tr key={empleado.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className="py-4 px-4">
                        <p className="font-medium text-foreground">{empleado.nombre}</p>
                      </td>
                      <td className="py-4 px-4 text-foreground">{empleado.cargo}</td>
                      <td className="py-4 px-4 text-foreground">{empleado.departamento}</td>
                      <td className="py-4 px-4">
                        <span className="px-3 py-1 rounded-full text-xs bg-success/10 text-success">
                          {empleado.estado}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <Button variant="ghost" size="sm">
                          Ver detalles
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Empleados;
