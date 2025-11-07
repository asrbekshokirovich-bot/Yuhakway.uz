import { useState, useEffect } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle2, Clock } from "lucide-react";

interface StudentStatusTrackerProps {
  studentId: string;
  compact?: boolean;
}

interface StudentStatus {
  id?: string;
  student_id: string;
  apostille_ready: boolean;
  documents_collected: boolean;
  initial_payment_paid: boolean;
  application_submitted: boolean;
}

export function StudentStatusTracker({ studentId, compact = true }: StudentStatusTrackerProps) {
  const [status, setStatus] = useState<StudentStatus>({
    student_id: studentId,
    apostille_ready: false,
    documents_collected: false,
    initial_payment_paid: false,
    application_submitted: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatus();
    
    // Subscribe to realtime updates
    const channel = supabase
      .channel(`student_status_${studentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_status_tracking',
          filter: `student_id=eq.${studentId}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            setStatus(payload.new as StudentStatus);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [studentId]);

  const loadStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('student_status_tracking')
        .select('*')
        .eq('student_id', studentId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setStatus(data);
      }
    } catch (error) {
      console.error('Error loading student status:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (field: keyof StudentStatus) => {
    if (typeof status[field] !== 'boolean') return;

    const newValue = !status[field];
    const timestampField = `${field}_at` as any;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const updateData = {
        [field]: newValue,
        [timestampField]: newValue ? new Date().toISOString() : null,
        last_updated_by: user?.id,
      };

      if (status.id) {
        // Update existing record
        const { error } = await supabase
          .from('student_status_tracking')
          .update(updateData)
          .eq('id', status.id);

        if (error) throw error;
      } else {
        // Insert new record
        const { data, error } = await supabase
          .from('student_status_tracking')
          .insert({
            student_id: studentId,
            ...updateData,
          })
          .select()
          .single();

        if (error) throw error;
        if (data) setStatus(data);
      }

      toast.success(newValue ? 'Status marked as complete' : 'Status marked as pending');
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="space-y-2 pt-3 border-t">
        <div className="h-6 bg-muted animate-pulse rounded" />
        <div className="h-6 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  const statusItems = [
    { key: 'apostille_ready' as const, label: 'Apostille Ready', icon: status.apostille_ready ? CheckCircle2 : Clock },
    { key: 'documents_collected' as const, label: 'Documents Collected', icon: status.documents_collected ? CheckCircle2 : Clock },
    { key: 'initial_payment_paid' as const, label: 'Initial Payment', icon: status.initial_payment_paid ? CheckCircle2 : Clock },
    { key: 'application_submitted' as const, label: 'Application Submitted', icon: status.application_submitted ? CheckCircle2 : Clock },
  ];

  return (
    <div className="space-y-2 pt-3 border-t">
      <div className="text-xs font-medium text-muted-foreground mb-2">Student Status</div>
      {statusItems.map(({ key, label, icon: Icon }) => (
        <div 
          key={key}
          className="flex items-center justify-between hover:bg-accent/50 rounded p-1.5 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Icon className={`h-3.5 w-3.5 ${status[key] ? 'text-green-500' : 'text-yellow-500'}`} />
            <span className="text-xs">{label}</span>
          </div>
          <Checkbox 
            checked={status[key]}
            onCheckedChange={() => toggleStatus(key)}
          />
        </div>
      ))}
    </div>
  );
}
