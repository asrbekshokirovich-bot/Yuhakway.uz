import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Plus, Package, CheckCircle, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CreateDeliveryModal } from "./CreateDeliveryModal";
import { DeliveryDetailModal } from "./DeliveryDetailModal";
import { format } from "date-fns";

export function DeliveryTab() {
  const { toast } = useToast();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<any>(null);

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const fetchDeliveries = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("document_deliveries")
      .select(`
        *,
        university:universities(name_en),
        creator:created_by(full_name)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load deliveries",
        variant: "destructive"
      });
    } else {
      setDeliveries(data || []);
    }
    setLoading(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "in_progress":
        return <Clock className="h-4 w-4 text-blue-500" />;
      case "cancelled":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      pending: "secondary",
      in_progress: "default",
      completed: "default",
      cancelled: "destructive"
    };

    return (
      <Badge variant={variants[status] || "secondary"} className="capitalize">
        {status.replace("_", " ")}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground animate-pulse" />
          <p className="text-muted-foreground">Loading deliveries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Document Deliveries to South Korea</h2>
          <p className="text-muted-foreground">
            Manage document deliveries to universities (3 copies per student)
          </p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Delivery
        </Button>
      </div>

      {deliveries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No deliveries yet</p>
            <p className="text-muted-foreground mb-4">
              Create your first document delivery batch
            </p>
            <Button onClick={() => setCreateModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Delivery
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {deliveries.map((delivery) => (
            <Card
              key={delivery.id}
              className="cursor-pointer hover:bg-accent/50 transition-colors"
              onClick={() => setSelectedDelivery(delivery)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(delivery.status)}
                    <div>
                      <CardTitle className="text-lg">
                        {delivery.university?.name_en || "Unknown University"}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Created {format(new Date(delivery.created_at), "PPP")}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(delivery.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Delivery Date:</span>
                    <p className="font-medium">
                      {delivery.delivery_date
                        ? format(new Date(delivery.delivery_date), "PPP")
                        : "Not set"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Created By:</span>
                    <p className="font-medium">{delivery.creator?.full_name || "Unknown"}</p>
                  </div>
                </div>
                {delivery.notes && (
                  <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
                    {delivery.notes}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateDeliveryModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onSuccess={fetchDeliveries}
      />

      {selectedDelivery && (
        <DeliveryDetailModal
          open={!!selectedDelivery}
          onOpenChange={(open) => !open && setSelectedDelivery(null)}
          delivery={selectedDelivery}
          onUpdate={fetchDeliveries}
        />
      )}
    </div>
  );
}
