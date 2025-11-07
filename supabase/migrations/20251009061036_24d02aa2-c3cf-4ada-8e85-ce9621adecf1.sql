-- Create task_assignees junction table for multiple assignees
CREATE TABLE task_assignees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES reminders(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(task_id, user_id)
);

-- Create subtasks table
CREATE TABLE subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_task_id uuid REFERENCES reminders(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  is_completed boolean DEFAULT false,
  completed_at timestamptz,
  completed_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE task_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for task_assignees
CREATE POLICY "Staff can view task assignees"
ON task_assignees FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM reminders
    WHERE reminders.id = task_assignees.task_id
    AND (
      reminders.assigned_to = auth.uid()
      OR reminders.created_by = auth.uid()
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'super_admin')
    )
  )
);

CREATE POLICY "Staff can manage task assignees"
ON task_assignees FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM reminders
    WHERE reminders.id = task_assignees.task_id
    AND (
      reminders.created_by = auth.uid()
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'super_admin')
    )
  )
);

-- RLS Policies for subtasks
CREATE POLICY "Staff can view subtasks"
ON subtasks FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM reminders
    WHERE reminders.id = subtasks.parent_task_id
    AND (
      reminders.assigned_to = auth.uid()
      OR reminders.created_by = auth.uid()
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'super_admin')
    )
  )
);

CREATE POLICY "Staff can manage subtasks"
ON subtasks FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM reminders
    WHERE reminders.id = subtasks.parent_task_id
    AND (
      reminders.created_by = auth.uid()
      OR reminders.assigned_to = auth.uid()
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'super_admin')
    )
  )
);

-- Add indexes
CREATE INDEX idx_task_assignees_task_id ON task_assignees(task_id);
CREATE INDEX idx_task_assignees_user_id ON task_assignees(user_id);
CREATE INDEX idx_subtasks_parent_task_id ON subtasks(parent_task_id);

-- Add trigger for subtasks updated_at
CREATE TRIGGER update_subtasks_updated_at
BEFORE UPDATE ON subtasks
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();