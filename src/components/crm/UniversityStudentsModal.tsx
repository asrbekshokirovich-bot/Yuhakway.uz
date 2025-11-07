import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Users, Mail, Phone, FileCheck, CheckCircle2, XCircle, Clock } from "lucide-react";
import { StudentStatusTracker } from "./StudentStatusTracker";

interface UniversityStudentsModalProps {
  universityId: string | null;
  universityName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStudentClick?: (studentId: string) => void;
}

export function UniversityStudentsModal({ 
  universityId, 
  universityName,
  open, 
  onOpenChange,
  onStudentClick 
}: UniversityStudentsModalProps) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (universityId && open) {
      loadStudents();
    }
  }, [universityId, open]);

  const loadStudents = async () => {
    if (!universityId) return;
    
    setLoading(true);
    try {
      // Get all applications for this university
      const { data: applications, error: appsError } = await supabase
        .from('applications')
        .select(`
          *,
          student:profiles!applications_student_id_fkey(
            id,
            full_name,
            email,
            phone,
            office_location,
            created_at,
            student_status_tracking(*)
          )
        `)
        .eq('university_id', universityId)
        .order('created_at', { ascending: false });

      if (appsError) throw appsError;

      // Group by student and get their application status
      const studentMap = new Map();
      applications?.forEach(app => {
        if (app.student) {
          const existingStudent = studentMap.get(app.student.id);
          if (!existingStudent) {
            studentMap.set(app.student.id, {
              ...app.student,
              application: app,
              applicationStatus: app.status,
            });
          }
        }
      });

      setStudents(Array.from(studentMap.values()));
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    if (status === 'offer_received' || status === 'visa_approved' || status === 'completed') {
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    }
    if (status === 'rejected') {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    return <Clock className="h-4 w-4 text-yellow-500" />;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      inquiry: "secondary",
      application_submitted: "default",
      documents_pending: "secondary",
      under_review: "default",
      offer_received: "default",
      visa_applied: "default",
      visa_approved: "default",
      completed: "default",
      rejected: "destructive",
    };
    return colors[status] || "secondary";
  };

  const acceptedStudents = students.filter(s => 
    ['offer_received', 'visa_approved', 'completed'].includes(s.applicationStatus)
  );
  const pendingStudents = students.filter(s => 
    !['offer_received', 'visa_approved', 'completed', 'rejected'].includes(s.applicationStatus)
  );
  const rejectedStudents = students.filter(s => s.applicationStatus === 'rejected');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Students Applying to {universityName}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading students...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Accepted
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{acceptedStudents.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Clock className="h-4 w-4 text-yellow-500" />
                    Pending
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{pendingStudents.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-red-500" />
                    Rejected
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{rejectedStudents.length}</p>
                </CardContent>
              </Card>
            </div>

            {students.length === 0 ? (
              <div className="py-12 text-center">
                <Users className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-muted-foreground">No students have applied to this university yet</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {students.map((student) => (
                  <Card
                    key={student.id}
                    className="card-hover cursor-pointer transition-all hover:shadow-lg border-border/50"
                    onClick={() => {
                      if (onStudentClick) {
                        onStudentClick(student.id);
                        onOpenChange(false);
                      }
                    }}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-md">
                            <Users className="h-6 w-6 text-primary-foreground" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{student.full_name}</CardTitle>
                            <div className="flex items-center gap-2 mt-1">
                              {getStatusIcon(student.applicationStatus)}
                              <Badge variant={getStatusColor(student.applicationStatus) as any} className="text-xs">
                                {student.applicationStatus?.replace(/_/g, ' ')}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground truncate">{student.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">{student.phone || 'No phone'}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                        <span>Applied: {new Date(student.application.created_at).toLocaleDateString()}</span>
                        {student.office_location && (
                          <Badge variant="outline" className="text-xs">
                            {student.office_location}
                          </Badge>
                        )}
                      </div>

                      {/* Student Status Tracker */}
                      <div onClick={(e) => e.stopPropagation()}>
                        <StudentStatusTracker studentId={student.id} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
