import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface AddApplicationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  studentId?: string;
}

export default function AddApplicationModal({ open, onOpenChange, onSuccess, studentId }: AddApplicationModalProps) {
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedUniversities, setSelectedUniversities] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    student_id: studentId || "",
    program: "",
    status: "inquiry",
    notes: ""
  });

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open]);

  useEffect(() => {
    if (studentId) {
      setFormData(prev => ({ ...prev, student_id: studentId }));
    }
  }, [studentId]);

  const loadData = async () => {
    // Load students
    const { data: studentsData } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .order("full_name", { ascending: true });

    setStudents(studentsData || []);

    // Load universities
    const { data: universitiesData } = await supabase
      .from("universities")
      .select("id, name_en")
      .eq("is_active", true)
      .order("name_en", { ascending: true });

    setUniversities(universitiesData || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedUniversities.length === 0) {
      toast.error("Please select at least one university");
      return;
    }
    
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Create applications for all selected universities
      const applications = selectedUniversities.map(universityName => ({
        student_id: formData.student_id,
        university: universityName,
        program: formData.program || undefined,
        status: formData.status as any,
        notes: formData.notes || undefined,
        counselor_id: user.id || undefined
      }));

      const { error } = await supabase
        .from("applications")
        .insert(applications);

      if (error) throw error;

      toast.success(`${selectedUniversities.length} application(s) created successfully`);
      onSuccess();
      onOpenChange(false);
      setSelectedUniversities([]);
      setFormData({
        student_id: studentId || "",
        program: "",
        status: "inquiry",
        notes: ""
      });
    } catch (error) {
      console.error("Error creating applications:", error);
      toast.error("Failed to create applications");
    } finally {
      setLoading(false);
    }
  };

  const toggleUniversity = (universityName: string) => {
    setSelectedUniversities(prev => 
      prev.includes(universityName)
        ? prev.filter(u => u !== universityName)
        : [...prev, universityName]
    );
  };

  const removeUniversity = (universityName: string) => {
    setSelectedUniversities(prev => prev.filter(u => u !== universityName));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Applications</DialogTitle>
          <DialogDescription>
            Select multiple universities to apply to at once
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!studentId && (
            <div>
              <Label htmlFor="student_id">Student *</Label>
              <Select
                value={formData.student_id}
                onValueChange={(value) => setFormData({ ...formData, student_id: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.full_name} ({student.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label>Universities * (Select multiple)</Label>
            <div className="mt-2 space-y-2 max-h-64 overflow-y-auto border rounded-md p-3">
              {universities.map((uni) => (
                <div key={uni.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={uni.id}
                    checked={selectedUniversities.includes(uni.name_en)}
                    onCheckedChange={() => toggleUniversity(uni.name_en)}
                  />
                  <label
                    htmlFor={uni.id}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {uni.name_en}
                  </label>
                </div>
              ))}
            </div>
            
            {selectedUniversities.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Label className="w-full text-xs text-muted-foreground">
                  Selected ({selectedUniversities.length}):
                </Label>
                {selectedUniversities.map((uni) => (
                  <Badge key={uni} variant="secondary" className="gap-1">
                    {uni}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => removeUniversity(uni)}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="program">Program</Label>
            <Input
              id="program"
              value={formData.program}
              onChange={(e) => setFormData({ ...formData, program: e.target.value })}
              placeholder="e.g., Computer Science (optional, can be different for each)"
            />
          </div>

          <div>
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData({ ...formData, status: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inquiry">Inquiry</SelectItem>
                <SelectItem value="application_submitted">Application Submitted</SelectItem>
                <SelectItem value="documents_pending">Documents Pending</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="offer_received">Offer Received</SelectItem>
                <SelectItem value="visa_applied">Visa Applied</SelectItem>
                <SelectItem value="visa_approved">Visa Approved</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any relevant notes..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || selectedUniversities.length === 0}>
              {loading 
                ? "Creating..." 
                : `Create ${selectedUniversities.length} Application${selectedUniversities.length !== 1 ? 's' : ''}`
              }
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
