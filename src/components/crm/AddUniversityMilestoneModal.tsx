import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";

interface AddUniversityMilestoneModalProps {
  universityId: string;
  universityName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddUniversityMilestoneModal = ({
  universityId,
  universityName,
  open,
  onOpenChange,
  onSuccess,
}: AddUniversityMilestoneModalProps) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [milestoneType, setMilestoneType] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");
  const [isMandatory, setIsMandatory] = useState(true);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !milestoneType || !milestoneDate) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase.from("university_milestones").insert({
        university_id: universityId,
        title,
        description: description || null,
        milestone_type: milestoneType,
        milestone_date: milestoneDate,
        is_mandatory: isMandatory,
        created_by: user?.id,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "University milestone added successfully",
      });

      // Reset form
      setTitle("");
      setDescription("");
      setMilestoneType("");
      setMilestoneDate("");
      setIsMandatory(true);
      
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Milestone for {universityName}</DialogTitle>
          <DialogDescription>
            Create a milestone that will apply to all students applying to this university
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Application Deadline"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="milestone-type">Type *</Label>
            <Select value={milestoneType} onValueChange={setMilestoneType} required>
              <SelectTrigger id="milestone-type">
                <SelectValue placeholder="Select milestone type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="application_deadline">Application Deadline</SelectItem>
                <SelectItem value="tuition_payment">Tuition Payment</SelectItem>
                <SelectItem value="document_submission">Document Submission</SelectItem>
                <SelectItem value="enrollment">Enrollment</SelectItem>
                <SelectItem value="orientation">Orientation</SelectItem>
                <SelectItem value="semester_start">Semester Start</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="milestone-date">Date *</Label>
            <Input
              id="milestone-date"
              type="date"
              value={milestoneDate}
              onChange={(e) => setMilestoneDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional details about this milestone..."
              rows={3}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is-mandatory"
              checked={isMandatory}
              onCheckedChange={(checked) => setIsMandatory(checked as boolean)}
            />
            <Label htmlFor="is-mandatory" className="text-sm font-normal">
              This is a mandatory milestone
            </Label>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Adding..." : "Add Milestone"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};