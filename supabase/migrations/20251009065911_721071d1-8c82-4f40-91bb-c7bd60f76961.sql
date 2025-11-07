-- Create a function to automatically create tasks for Ibrokhim for application and interview milestones
CREATE OR REPLACE FUNCTION public.auto_assign_application_tasks()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ibrokhim_id UUID;
BEGIN
  -- Find Ibrokhim's user ID (South Korea staff member)
  SELECT id INTO ibrokhim_id
  FROM public.profiles
  WHERE full_name ILIKE '%ibrokhim%'
  LIMIT 1;

  -- If Ibrokhim exists and this is an application or interview milestone
  IF ibrokhim_id IS NOT NULL AND (
    NEW.milestone_type IN ('application_deadline', 'interview', 'visa_interview') OR
    NEW.title ILIKE '%application%' OR
    NEW.title ILIKE '%interview%'
  ) THEN
    -- Create a reminder task for Ibrokhim
    INSERT INTO public.reminders (
      title,
      description,
      due_date,
      priority,
      status,
      assigned_to,
      created_by,
      student_id
    ) VALUES (
      NEW.title || ' - ' || COALESCE(
        (SELECT name_en FROM public.universities WHERE id = NEW.university_id LIMIT 1),
        'University Task'
      ),
      NEW.description,
      NEW.milestone_date::timestamp,
      CASE
        WHEN NEW.milestone_date < CURRENT_DATE + INTERVAL '7 days' THEN 'high'
        WHEN NEW.milestone_date < CURRENT_DATE + INTERVAL '14 days' THEN 'medium'
        ELSE 'low'
      END,
      'pending',
      ibrokhim_id,
      ibrokhim_id,
      NULL
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for university milestones
DROP TRIGGER IF EXISTS auto_assign_university_milestone_tasks ON public.university_milestones;
CREATE TRIGGER auto_assign_university_milestone_tasks
AFTER INSERT OR UPDATE ON public.university_milestones
FOR EACH ROW
WHEN (NEW.milestone_date >= CURRENT_DATE)
EXECUTE FUNCTION public.auto_assign_application_tasks();

-- Create a function for application milestones
CREATE OR REPLACE FUNCTION public.auto_assign_app_milestone_tasks()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ibrokhim_id UUID;
  student_id_var UUID;
BEGIN
  -- Find Ibrokhim's user ID
  SELECT id INTO ibrokhim_id
  FROM public.profiles
  WHERE full_name ILIKE '%ibrokhim%'
  LIMIT 1;

  -- Get student_id from application
  SELECT applications.student_id INTO student_id_var
  FROM public.applications
  WHERE applications.id = NEW.application_id;

  -- If Ibrokhim exists and this is an application or interview milestone
  IF ibrokhim_id IS NOT NULL AND (
    NEW.milestone_type IN ('application_deadline', 'interview', 'visa_interview', 'document_submission') OR
    NEW.title ILIKE '%application%' OR
    NEW.title ILIKE '%interview%'
  ) THEN
    -- Create a reminder task for Ibrokhim
    INSERT INTO public.reminders (
      title,
      description,
      due_date,
      priority,
      status,
      assigned_to,
      created_by,
      student_id
    ) VALUES (
      NEW.title || ' - Student Application',
      NEW.description,
      NEW.milestone_date::timestamp,
      CASE
        WHEN NEW.milestone_date < CURRENT_DATE + INTERVAL '7 days' THEN 'high'
        WHEN NEW.milestone_date < CURRENT_DATE + INTERVAL '14 days' THEN 'medium'
        ELSE 'low'
      END,
      'pending',
      ibrokhim_id,
      ibrokhim_id,
      student_id_var
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for application milestones
DROP TRIGGER IF EXISTS auto_assign_app_milestone_tasks ON public.application_milestones;
CREATE TRIGGER auto_assign_app_milestone_tasks
AFTER INSERT OR UPDATE ON public.application_milestones
FOR EACH ROW
WHEN (NEW.milestone_date >= CURRENT_DATE AND NEW.is_completed = false)
EXECUTE FUNCTION public.auto_assign_app_milestone_tasks();