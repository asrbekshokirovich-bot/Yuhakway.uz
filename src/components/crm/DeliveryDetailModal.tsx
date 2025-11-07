import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, XCircle, Clock } from "lucide-react";

interface DeliveryDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  delivery: any;
  onUpdate: () => void;
}

export function DeliveryDetailModal({ open, onOpenChange, delivery, onUpdate }: DeliveryDetailModalProps) {
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [missingReason, setMissingReason] = useState("");

  useEffect(() => {
    if (open && delivery) {
      fetchDeliveryItems();
    }
  }, [open, delivery]);

  const fetchDeliveryItems = async () => {
    const { data, error } = await supabase
      .from("delivery_items")
      .select(`
        *,
        student:profiles!delivery_items_student_id_fkey(full_name)
      `)
      .eq("delivery_id", delivery.id)
      .order("student_id")
      .order("document_type");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load delivery items",
        variant: "destructive"
      });
    } else {
      setItems(data || []);
    }
  };

  const updateItemStatus = async (itemId: string, status: string, reason?: string) => {
    setLoading(true);
    const updateData: any = { status };
    if (status === "missing" && reason) {
      updateData.missing_reason = reason;
    }

    const { error } = await supabase
      .from("delivery_items")
      .update(updateData)
      .eq("id", itemId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update item status",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Success",
        description: "Item status updated"
      });
      fetchDeliveryItems();
      setEditingItem(null);
      setMissingReason("");
    }
    setLoading(false);
  };

  const updateDeliveryStatus = async (status: "pending" | "in_progress" | "completed" | "cancelled") => {
    setLoading(true);
    const { error } = await supabase
      .from("document_deliveries")
      .update({ status })
      .eq("id", delivery.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update delivery status",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Success",
        description: "Delivery status updated"
      });
      onUpdate();
    }
    setLoading(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "sent":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "missing":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const stats = {
    total: items.length,
    sent: items.filter(i => i.status === "sent").length,
    pending: items.filter(i => i.status === "pending").length,
    missing: items.filter(i => i.status === "missing").length
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            Delivery Details - {delivery.university?.name_en}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-4 gap-4">
            <div className="border rounded-lg p-4">
              <p className="text-sm text-muted-foreground">Total Documents</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="border rounded-lg p-4 bg-green-50 dark:bg-green-950">
              <p className="text-sm text-muted-foreground">Sent</p>
              <p className="text-2xl font-bold text-green-600">{stats.sent}</p>
            </div>
            <div className="border rounded-lg p-4 bg-blue-50 dark:bg-blue-950">
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold text-blue-600">{stats.pending}</p>
            </div>
            <div className="border rounded-lg p-4 bg-red-50 dark:bg-red-950">
              <p className="text-sm text-muted-foreground">Missing</p>
              <p className="text-2xl font-bold text-red-600">{stats.missing}</p>
            </div>
          </div>

          {/* Delivery Status */}
          <div className="flex items-center gap-4">
            <Label>Delivery Status:</Label>
            <Select
              value={delivery.status}
              onValueChange={updateDeliveryStatus}
              disabled={loading}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Items Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Document Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Missing Reason</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.student?.full_name || "Unknown"}</TableCell>
                    <TableCell>{item.document_type}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(item.status)}
                        <span className="capitalize">{item.status}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {editingItem === item.id ? (
                        <Textarea
                          value={missingReason}
                          onChange={(e) => setMissingReason(e.target.value)}
                          placeholder="Reason for missing document..."
                          className="min-h-[60px]"
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          {item.missing_reason || "-"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingItem === item.id ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => updateItemStatus(item.id, "missing", missingReason)}
                            disabled={!missingReason || loading}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingItem(null);
                              setMissingReason("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateItemStatus(item.id, "sent")}
                            disabled={item.status === "sent" || loading}
                          >
                            Mark Sent
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingItem(item.id);
                              setMissingReason(item.missing_reason || "");
                            }}
                            disabled={item.status === "missing" || loading}
                          >
                            Mark Missing
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
