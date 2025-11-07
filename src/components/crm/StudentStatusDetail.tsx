import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle2, Clock, User, Calendar } from "lucide-react";
import { format } from "date-fns";

interface StudentStatusDetailProps {
  studentId: string;
}

interface StatusItem {
  key: string;
  label: string;
  field: keyof StudentStatus;
  timestampField: string;
  category: string;
}

interface StudentStatus {
  id?: string;
  student_id: string;
  apostille_ready: boolean;
  apostille_ready_at?: string;
  documents_collected: boolean;
  documents_collected_at?: string;
  documents_translated: boolean;
  documents_translated_at?: string;
  initial_payment_paid: boolean;
  initial_payment_paid_at?: string;
  tuition_paid: boolean;
  tuition_paid_at?: string;
  full_payment_completed: boolean;
  full_payment_completed_at?: string;
  application_submitted: boolean;
  application_submitted_at?: string;
  admission_letter_received: boolean;
  admission_letter_received_at?: string;
  visa_documents_ready: boolean;
  visa_documents_ready_at?: string;
  visa_applied: boolean;
  visa_applied_at?: string;
  last_updated_by?: string;
  created_at?: string;
  updated_at?: string;
}

const STATUS_ITEMS: StatusItem[] = [
  { key: 'apostille', label: 'Apostille Ready', field: 'apostille_ready', timestampField: 'apostille_ready_at', category: 'Documents' },
  { key: 'collected', label: 'Documents Collected', field: 'documents_collected', timestampField: 'documents_collected_at', category: 'Documents' },
  { key: 'translated', label: 'Documents Translated', field: 'documents_translated', timestampField: 'documents_translated_at', category: 'Documents' },
  { key: 'initial', label: 'Initial Payment Paid', field: 'initial_payment_paid', timestampField: 'initial_payment_paid_at', category: 'Payments' },
  { key: 'tuition', label: 'Tuition Paid', field: 'tuition_paid', timestampField: 'tuition_paid_at', category: 'Payments' },
  { key: 'full', label: 'Full Payment Completed', field: 'full_payment_completed', timestampField: 'full_payment_completed_at', category: 'Payments' },
  { key: 'submitted', label: 'Application Submitted', field: 'application_submitted', timestampField: 'application_submitted_at', category: 'Application' },
  { key: 'admission', label: 'Admission Letter Received', field: 'admission_letter_received', timestampField: 'admission_letter_received_at', category: 'Application' },
  { key: 'visa_docs', label: 'Visa Documents Ready', field: 'visa_documents_ready', timestampField: 'visa_documents_ready_at', category: 'Visa' },
  { key: 'visa', label: 'Visa Applied', field: 'visa_applied', timestampField: 'visa_applied_at', category: 'Visa' },
];

export function StudentStatusDetail({ studentId }: StudentStatusDetailProps) {
  const [status, setStatus] = useState<StudentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [updaterNames, setUpdaterNames] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    loadStatus();
    
    // Subscribe to realtime updates
    const channel = supabase
      .channel(`student_status_detail_${studentId}`)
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
            if (payload.new.last_updated_by) {
              loadUpdaterName(payload.new.last_updated_by);
            }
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
        if (data.last_updated_by) {
          loadUpdaterName(data.last_updated_by);
        }
      } else {
        // Create initial record
        const { data: newStatus, error: insertError } = await supabase
          .from('student_status_tracking')
          .insert({ student_id: studentId })
          .select()
          .single();

        if (insertError) throw insertError;
        setStatus(newStatus);
      }
    } catch (error) {
      console.error('Error loading student status:', error);
      toast.error('Failed to load student status');
    } finally {
      setLoading(false);
    }
  };

  const loadUpdaterName = async (userId: string) => {
    if (updaterNames[userId]) return;

    try {
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userId)
        .single();

      if (data) {
        setUpdaterNames(prev => ({ ...prev, [userId]: data.full_name }));
      }
    } catch (error) {
      console.error('Error loading updater name:', error);
    }
  };

  const toggleStatus = async (item: StatusItem) => {
    if (!status) return;

    const newValue = !status[item.field];
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const updateData = {
        [item.field]: newValue,
        [item.timestampField]: newValue ? new Date().toISOString() : null,
        last_updated_by: user?.id,
      };

      const { error } = await supabase
        .from('student_status_tracking')
        .update(updateData)
        .eq('student_id', studentId);

      if (error) throw error;

      toast.success(newValue ? `${item.label} marked as complete` : `${item.label} marked as pending`);
      loadStatus();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  const markAllComplete = async (category: string) => {
    const categoryItems = STATUS_ITEMS.filter(item => item.category === category);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const now = new Date().toISOString();
      
      const updateData: any = {
        last_updated_by: user?.id,
      };
      
      categoryItems.forEach(item => {
        updateData[item.field] = true;
        updateData[item.timestampField] = now;
      });

      const { error } = await supabase
        .from('student_status_tracking')
        .update(updateData)
        .eq('student_id', studentId);

      if (error) throw error;

      toast.success(`All ${category} statuses marked as complete`);
      loadStatus();
    } catch (error) {
      console.error('Error updating statuses:', error);
      toast.error('Failed to update statuses');
    }
  };

  if (loading) {
    return <div>Loading status...</div>;
  }

  if (!status) {
    return <div>No status data available</div>;
  }

  const categories = ['Documents', 'Payments', 'Application', 'Visa'];

  return (
    <div className="space-y-6">
      {categories.map(category => {
        const categoryItems = STATUS_ITEMS.filter(item => item.category === category);
        const allComplete = categoryItems.every(item => status[item.field]);
        
        return (
          <Card key={category}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{category}</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => markAllComplete(category)}
                  disabled={allComplete}
                >
                  Mark All Complete
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {categoryItems.map(item => {
                const isComplete = status[item.field];
                const timestamp = status[item.timestampField as keyof StudentStatus] as string | undefined;
                
                return (
                  <div
                    key={item.key}
                    className="flex items-start justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
                    onClick={() => toggleStatus(item)}
                  >
                    <div className="flex items-start gap-3 flex-1">
                      {isComplete ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                      ) : (
                        <Clock className="h-5 w-5 text-yellow-500 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium">{item.label}</h4>
                        {timestamp && (
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(timestamp), 'PPp')}
                            </div>
                            {status.last_updated_by && updaterNames[status.last_updated_by] && (
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {updaterNames[status.last_updated_by]}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant={isComplete ? "outline" : "default"}
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStatus(item);
                      }}
                    >
                      {isComplete ? 'Mark Pending' : 'Mark Complete'}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
