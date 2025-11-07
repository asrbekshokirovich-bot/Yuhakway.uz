import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AddMilestoneModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  applicationId: string;
}

export default function AddMilestoneModal({ open, onOpenChange, onSuccess, applicationId }: AddMilestoneModalProps) {
  const [loading, setLoading] = useState(false);
  const [milestoneDate, setMilestoneDate] = useState<Date>();
  const [formData, setFormData] = useState({
    milestone_type: "",
    title: "",
    description: ""
  });

  const milestoneTypes = [
    { value: "application_deadline", label: "Application Deadline" },
    { value: "document_submission", label: "Document Submission" },
    { value: "tuition_payment", label: "Tuition Fee Payment" },
    { value: "visa_application", label: "Visa Application" },
    { value: "visa_interview", label: "Visa Interview" },
    { value: "enrollment_deadline", label: "Enrollment Deadline" },
    { value: "orientation", label: "Orientation" },
    { value: "semester_start", label: "Semester Start" },
    { value: "other", label: "Other" }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneDate) {
      toast.error("Please select a date");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from("application_milestones")
        .insert({
          application_id: applicationId,
          milestone_type: formData.milestone_type,
          milestone_date: format(milestoneDate, "yyyy-MM-dd"),
          title: formData.title,
          description: formData.description || undefined
        });

      if (error) throw error;

      toast.success("Milestone added successfully");
      onSuccess();
      onOpenChange(false);
      setFormData({ milestone_type: "", title: "", description: "" });
      setMilestoneDate(undefined);
    } catch (error) {
      console.error("Error creating milestone:", error);
      toast.error("Failed to create milestone");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Important Date</DialogTitle>
          <DialogDescription>
            Set deadlines and important dates for this application
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="milestone_type">Type *</Label>
            <Select
              value={formData.milestone_type}
              onValueChange={(value) => setFormData({ ...formData, milestone_type: value })}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {milestoneTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Submit application documents"
              required
            />
          </div>

          <div>
            <Label>Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !milestoneDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {milestoneDate ? format(milestoneDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={milestoneDate}
                  onSelect={setMilestoneDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Additional details..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Milestone"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}