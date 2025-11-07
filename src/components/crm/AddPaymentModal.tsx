import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { addWorkingDays, formatDateForInput } from "@/lib/dateUtils";

interface AddPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
  studentPlan: string | null;
  contractDate: string | null;
  onPaymentAdded: () => void;
}

const PLAN_AMOUNTS = {
  comfort: { initial: 2000000, post_acceptance: 2000000 },
  special: { initial: 3000000, post_acceptance: 2000000 },
  vip: { initial: 65300000 }
};

export const AddPaymentModal = ({ 
  isOpen, 
  onClose, 
  studentId, 
  studentPlan,
  contractDate,
  onPaymentAdded 
}: AddPaymentModalProps) => {
  const [amount, setAmount] = useState("");
  const [paymentType, setPaymentType] = useState<"initial" | "post_acceptance" | "refund">("initial");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [notes, setNotes] = useState("");
  const [chequeFile, setChequeFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Auto-calculate due date when payment type changes
  useEffect(() => {
    if (contractDate && paymentType === "initial") {
      const contractDateObj = new Date(contractDate);
      const dueDate = addWorkingDays(contractDateObj, 7);
      setDueDate(formatDateForInput(dueDate));
    } else if (paymentType === "post_acceptance") {
      // For post-acceptance, leave empty as it depends on result announcement
      setDueDate("");
    }
  }, [paymentType, contractDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let chequeUrl = null;

      // Upload cheque if provided
      if (chequeFile) {
        const fileExt = chequeFile.name.split('.').pop();
        const fileName = `${studentId}/${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('student-documents')
          .upload(fileName, chequeFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('student-documents')
          .getPublicUrl(fileName);
        
        chequeUrl = publicUrl;
      }

      // Insert payment record
      const { error } = await supabase
        .from('payments')
        .insert({
          student_id: studentId,
          amount: parseFloat(amount),
          payment_type: paymentType,
          payment_method: paymentMethod,
          cheque_url: chequeUrl,
          payment_date: paymentDate || null,
          due_date: dueDate || null,
          status: paymentDate ? 'paid' : 'pending',
          notes,
          created_by: user.id
        });

      if (error) throw error;

      toast.success("Payment record added successfully");
      onPaymentAdded();
      onClose();
      
      // Reset form
      setAmount("");
      setPaymentType("initial");
      setPaymentMethod("");
      setDueDate("");
      setPaymentDate("");
      setNotes("");
      setChequeFile(null);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const getSuggestedAmount = () => {
    if (!studentPlan) return "";
    const plan = studentPlan as keyof typeof PLAN_AMOUNTS;
    const planAmounts = PLAN_AMOUNTS[plan];
    if (!planAmounts) return "";
    
    if (paymentType === "initial") {
      return planAmounts.initial?.toString() || "";
    } else if (paymentType === "post_acceptance" && 'post_acceptance' in planAmounts) {
      return planAmounts.post_acceptance?.toString() || "";
    }
    return "";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Payment Record</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="paymentType">Payment Type</Label>
              <Select value={paymentType} onValueChange={(value: any) => setPaymentType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="initial">Initial Payment</SelectItem>
                  <SelectItem value="post_acceptance">Post-Acceptance Payment</SelectItem>
                  <SelectItem value="refund">Refund</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">
                Amount (UZS)
                {studentPlan && (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="ml-2 h-auto p-0 text-xs"
                    onClick={() => setAmount(getSuggestedAmount())}
                  >
                    Suggested: {getSuggestedAmount().toLocaleString()}
                  </Button>
                )}
              </Label>
              <Input
                id="amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="Enter amount"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dueDate">
                Due Date
                {paymentType === "initial" && contractDate && (
                  <span className="text-xs text-muted-foreground ml-2">
                    (Auto-calculated: 7 working days from contract)
                  </span>
                )}
                {paymentType === "post_acceptance" && (
                  <span className="text-xs text-muted-foreground ml-2">
                    (Set based on results announcement)
                  </span>
                )}
              </Label>
              <Input
                id="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentDate">Payment Date (if paid)</Label>
              <Input
                id="paymentDate"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentMethod">Payment Method</Label>
            <Input
              id="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              placeholder="Cash, Bank Transfer, Card, etc."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cheque">Upload Cheque/Receipt (Optional)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="cheque"
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setChequeFile(e.target.files?.[0] || null)}
                className="flex-1"
              />
              {chequeFile && (
                <Upload className="h-5 w-5 text-green-600" />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              {uploading ? "Adding..." : "Add Payment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
