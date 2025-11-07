import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, Plus } from "lucide-react";

interface AddTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  studentId?: string;
}

export default function AddTaskModal({ open, onOpenChange, onSuccess, studentId }: AddTaskModalProps) {
  const [loading, setLoading] = useState(false);
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [subtasks, setSubtasks] = useState<Array<{ title: string; description: string }>>([]);
  const [newSubtask, setNewSubtask] = useState({ title: "", description: "" });
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    due_date: "",
    priority: "medium",
    assigned_to: ""
  });

  useEffect(() => {
    if (open) {
      loadStaffMembers();
    }
  }, [open]);

  const loadStaffMembers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .in("role", ["admin", "counselor", "manager", "super_admin"])
        .order("full_name");

      if (error) throw error;
      setStaffMembers(data || []);
    } catch (error) {
      console.error("Error loading staff:", error);
    }
  };

  const toggleAssignee = (userId: string) => {
    setSelectedAssignees(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const addSubtask = () => {
    if (newSubtask.title.trim()) {
      setSubtasks([...subtasks, newSubtask]);
      setNewSubtask({ title: "", description: "" });
    }
  };

  const removeSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Create the main task
      const { data: taskData, error: taskError } = await supabase
        .from("reminders")
        .insert({
          title: formData.title,
          description: formData.description,
          due_date: formData.due_date,
          priority: formData.priority,
          student_id: studentId,
          assigned_to: selectedAssignees.length > 0 ? selectedAssignees[0] : user.id,
          created_by: user.id,
          status: "pending"
        })
        .select()
        .single();

      if (taskError) throw taskError;

      // Add multiple assignees
      if (selectedAssignees.length > 0) {
        const assigneeInserts = selectedAssignees.map(userId => ({
          task_id: taskData.id,
          user_id: userId
        }));

        const { error: assigneesError } = await supabase
          .from("task_assignees")
          .insert(assigneeInserts);

        if (assigneesError) throw assigneesError;
      }

      // Add subtasks
      if (subtasks.length > 0) {
        const subtaskInserts = subtasks.map(subtask => ({
          parent_task_id: taskData.id,
          title: subtask.title,
          description: subtask.description
        }));

        const { error: subtasksError } = await supabase
          .from("subtasks")
          .insert(subtaskInserts);

        if (subtasksError) throw subtasksError;
      }

      toast.success("Task created successfully");
      onSuccess();
      onOpenChange(false);
      setFormData({
        title: "",
        description: "",
        due_date: "",
        priority: "medium",
        assigned_to: ""
      });
      setSelectedAssignees([]);
      setSubtasks([]);
    } catch (error) {
      console.error("Error creating task:", error);
      toast.error("Failed to create task");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Task</DialogTitle>
          <DialogDescription>
            Add a new task or reminder for student follow-up
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title">Task Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Follow up on visa application"
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Add additional details..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="due_date">Due Date *</Label>
            <Input
              id="due_date"
              type="datetime-local"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="priority">Priority</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) => setFormData({ ...formData, priority: value })}
            >
              <SelectTrigger className="bg-background border-border z-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border z-[100]">
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Multiple Assignees */}
          <div>
            <Label>Assign To (Multiple)</Label>
            <div className="mt-2 space-y-2 max-h-48 overflow-y-auto p-3 border rounded-lg bg-muted/30">
              {staffMembers.map((staff) => (
                <div key={staff.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={staff.id}
                    checked={selectedAssignees.includes(staff.id)}
                    onCheckedChange={() => toggleAssignee(staff.id)}
                  />
                  <label
                    htmlFor={staff.id}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex items-center gap-2"
                  >
                    {staff.full_name}
                    <Badge variant="outline" className="text-xs">
                      {staff.role}
                    </Badge>
                  </label>
                </div>
              ))}
            </div>
            {selectedAssignees.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedAssignees.map(userId => {
                  const staff = staffMembers.find(s => s.id === userId);
                  return staff ? (
                    <Badge key={userId} variant="secondary" className="flex items-center gap-1">
                      {staff.full_name}
                      <X 
                        className="h-3 w-3 cursor-pointer" 
                        onClick={() => toggleAssignee(userId)}
                      />
                    </Badge>
                  ) : null;
                })}
              </div>
            )}
          </div>

          {/* Subtasks */}
          <div>
            <Label>Subtasks</Label>
            <div className="mt-2 space-y-2">
              {subtasks.map((subtask, index) => (
                <div key={index} className="flex items-start gap-2 p-2 bg-muted/30 rounded border">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{subtask.title}</p>
                    {subtask.description && (
                      <p className="text-xs text-muted-foreground">{subtask.description}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSubtask(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              
              <div className="space-y-2 p-3 border rounded-lg bg-background">
                <Input
                  placeholder="Subtask title"
                  value={newSubtask.title}
                  onChange={(e) => setNewSubtask({ ...newSubtask, title: e.target.value })}
                />
                <Textarea
                  placeholder="Subtask description (optional)"
                  value={newSubtask.description}
                  onChange={(e) => setNewSubtask({ ...newSubtask, description: e.target.value })}
                  rows={2}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addSubtask}
                  disabled={!newSubtask.title.trim()}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Subtask
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
