import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calendar, Phone, Mail, User, FileText, DollarSign, MessageSquare, Plus, CheckCircle2, Clock, Upload, Trash2, Download, CalendarIcon } from "lucide-react";
import AddMilestoneModal from "./AddMilestoneModal";
import { CommentSection } from "./CommentSection";
import { AddPaymentModal } from "./AddPaymentModal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { StudentStatusDetail } from "./StudentStatusDetail";

interface StudentDetailModalProps {
  studentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export default function StudentDetailModal({ studentId, open, onOpenChange, onUpdate }: StudentDetailModalProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [student, setStudent] = useState<any>(null);
  const [studentDetails, setStudentDetails] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [calls, setCalls] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [newNote, setNewNote] = useState("");
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payments, setPayments] = useState<any[]>([]);

  useEffect(() => {
    if (studentId && open) {
      loadStudentData();
    }
  }, [studentId, open]);

  const loadStudentData = async () => {
    if (!studentId) return;
    
    setLoading(true);
    try {
      // Load student profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", studentId)
        .single();

      setStudent(profileData);

      // Load student details
      const { data: detailsData } = await supabase
        .from("student_details")
        .select("*")
        .eq("student_id", studentId)
        .maybeSingle();

      setStudentDetails(detailsData);

      // Load applications
      const { data: appsData } = await supabase
        .from("applications")
        .select("*")
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });

      setApplications(appsData || []);

      // Load internal notes
      const { data: notesData } = await supabase
        .from("internal_notes")
        .select(`
          *,
          author:profiles!internal_notes_author_id_fkey(full_name)
        `)
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });

      setNotes(notesData || []);

      // Load call records
      const { data: callsData } = await supabase
        .from("call_records")
        .select(`
          *,
          staff:profiles!call_records_staff_id_fkey(full_name)
        `)
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });

      setCalls(callsData || []);

      // Load milestones for all applications
      const appIds = appsData?.map(app => app.id) || [];
      if (appIds.length > 0) {
        const { data: milestonesData } = await supabase
          .from("application_milestones")
          .select("*")
          .in("application_id", appIds)
          .order("milestone_date", { ascending: true });

        setMilestones(milestonesData || []);
      }

      // Load documents
      const { data: documentsData } = await supabase
        .from("documents")
        .select("*")
        .eq("student_id", studentId)
        .order("uploaded_at", { ascending: false });

      setDocuments(documentsData || []);

      // Load payments
      const { data: paymentsData } = await supabase
        .from("payments")
        .select("*")
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });

      setPayments(paymentsData || []);
    } catch (error) {
      console.error("Error loading student data:", error);
      toast.error("Failed to load student data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim() || !studentId) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("internal_notes")
        .insert({
          student_id: studentId,
          author_id: user.id,
          content: newNote,
          note_type: "general"
        });

      if (error) throw error;

      toast.success("Note added successfully");
      setNewNote("");
      loadStudentData();
    } catch (error) {
      console.error("Error adding note:", error);
      toast.error("Failed to add note");
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !studentId) return;

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to upload files");
        return;
      }

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileExt = file.name.split('.').pop();
        const fileName = `${studentId}/${Date.now()}-${file.name}`;

        // Upload to storage
        const { error: uploadError, data } = await supabase.storage
          .from('student-documents')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.error("Upload error:", uploadError);
          toast.error(`Failed to upload ${file.name}`);
          continue;
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('student-documents')
          .getPublicUrl(fileName);

        // Create document record
        const { error: dbError } = await supabase
          .from('documents')
          .insert({
            student_id: studentId,
            application_id: applications[0]?.id || null, // Link to first application if exists
            file_url: publicUrl,
            document_type: fileExt || 'unknown',
            status: 'pending'
          });

        if (dbError) {
          console.error("Database error:", dbError);
          toast.error(`Failed to save ${file.name} record`);
        }
      }

      toast.success(`${files.length} file(s) uploaded successfully`);
      loadStudentData();
    } catch (error) {
      console.error("Error uploading files:", error);
      toast.error("Failed to upload files");
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  const handleDeleteDocument = async (docId: string, fileUrl: string) => {
    try {
      // Extract file path from URL
      const urlParts = fileUrl.split('/student-documents/');
      if (urlParts.length < 2) {
        toast.error("Invalid file URL");
        return;
      }
      const filePath = urlParts[1].split('?')[0];

      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('student-documents')
        .remove([filePath]);

      if (storageError) {
        console.error("Storage deletion error:", storageError);
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId);

      if (dbError) throw dbError;

      toast.success("Document deleted successfully");
      loadStudentData();
    } catch (error) {
      console.error("Error deleting document:", error);
      toast.error("Failed to delete document");
    }
  };

  const handlePlanChange = async (newPlan: "comfort" | "special" | "vip") => {
    if (!studentId) return;
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ plan: newPlan })
        .eq("id", studentId);

      if (error) throw error;

      toast.success("Payment plan updated");
      loadStudentData();
      onUpdate();
    } catch (error) {
      console.error("Error updating plan:", error);
      toast.error("Failed to update plan");
    }
  };

  const handleContractDateChange = async (date: Date | undefined) => {
    if (!studentId || !date) return;
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ contract_date: format(date, "yyyy-MM-dd") })
        .eq("id", studentId);

      if (error) throw error;

      toast.success("Contract date updated");
      loadStudentData();
      onUpdate();
    } catch (error) {
      console.error("Error updating contract date:", error);
      toast.error("Failed to update contract date");
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      inquiry: "bg-blue-500",
      application_submitted: "bg-yellow-500",
      accepted: "bg-green-500",
      rejected: "bg-red-500",
      visa_approved: "bg-purple-500",
      enrolled: "bg-teal-500"
    };
    return colors[status] || "bg-gray-500";
  };

  if (!student) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {student.full_name}
          </DialogTitle>
          <DialogDescription>
            {t('studentDetail.profileDescription')}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="profile">{t('studentDetail.tabs.profile')}</TabsTrigger>
            <TabsTrigger value="status">Status</TabsTrigger>
            <TabsTrigger value="applications">{t('studentDetail.tabs.applications')}</TabsTrigger>
            <TabsTrigger value="payments">{t('studentDetail.tabs.payments')}</TabsTrigger>
            <TabsTrigger value="notes">{t('studentDetail.tabs.notes')}</TabsTrigger>
            <TabsTrigger value="calls">{t('studentDetail.tabs.calls')}</TabsTrigger>
            <TabsTrigger value="documents">{t('studentDetail.tabs.documents')}</TabsTrigger>
            <TabsTrigger value="comments">{t('studentDetail.tabs.comments')}</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t('studentDetail.personalInfo')}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t('studentDetail.fullName')}</Label>
                    <Input value={student.full_name || ""} disabled />
                  </div>
                  <div>
                    <Label>{t('studentDetail.email')}</Label>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <Input value={student.email || ""} disabled />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Phone</Label>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <Input value={student.phone || "Not provided"} disabled />
                    </div>
                  </div>
                  <div>
                    <Label>Telegram</Label>
                    <Input value={student.telegram_username || "Not provided"} disabled />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Birth Date</Label>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <Input value={student.birth_date || "Not provided"} disabled />
                    </div>
                  </div>
                  <div>
                    <Label>Office Location</Label>
                    <Input value={student.office_location || "Not assigned"} disabled />
                  </div>
                </div>

                <div>
                  <Label>Address</Label>
                  <Textarea value={student.address || "Not provided"} disabled rows={2} />
                </div>

                <div className="border-t pt-4 mt-4">
                  <h3 className="font-semibold mb-3">Payment Plan & Contract</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Select Plan</Label>
                      <Select value={student.plan || ""} onValueChange={handlePlanChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose payment plan" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="comfort">Comfort Plan (2M + 2M)</SelectItem>
                          <SelectItem value="special">Special Plan (3M + 2M)</SelectItem>
                          <SelectItem value="vip">VIP Plan (65.3M)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Contract Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !student.contract_date && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {student.contract_date ? format(new Date(student.contract_date), "PPP") : "Set contract date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarComponent
                            mode="single"
                            selected={student.contract_date ? new Date(student.contract_date) : undefined}
                            onSelect={handleContractDateChange}
                            initialFocus
                            className="pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  
                  {student.plan && (
                    <div className="mt-3 p-3 bg-muted rounded-md text-sm">
                      {student.plan === "comfort" && (
                        <p>📋 2,000,000 UZS upfront (7 working days from contract) + 2,000,000 UZS after acceptance (7 working days from results)</p>
                      )}
                      {student.plan === "special" && (
                        <p>📋 3,000,000 UZS upfront (7 working days from contract) + 2,000,000 UZS after acceptance (7 working days from results)</p>
                      )}
                      {student.plan === "vip" && (
                        <p>📋 65,300,000 UZS ($5,000) paid upfront (7 working days from contract)</p>
                      )}
                    </div>
                  )}
                </div>

                {studentDetails && (
                  <>
                    <div className="border-t pt-4 mt-4">
                      <h3 className="font-semibold mb-3">Education Details</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Target Country</Label>
                          <Input value={studentDetails.target_country || "Not specified"} disabled />
                        </div>
                        <div>
                          <Label>Education Level</Label>
                          <Input value={studentDetails.education_level || "Not specified"} disabled />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div>
                          <Label>English Proficiency</Label>
                          <Input value={studentDetails.english_proficiency || "Not specified"} disabled />
                        </div>
                        <div>
                          <Label>Korean Proficiency</Label>
                          <Input value={studentDetails.korean_proficiency || "Not specified"} disabled />
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h3 className="font-semibold mb-3">Emergency Contact</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <Label>Name</Label>
                          <Input value={studentDetails.emergency_contact_name || "Not provided"} disabled />
                        </div>
                        <div>
                          <Label>Phone</Label>
                          <Input value={studentDetails.emergency_contact_phone || "Not provided"} disabled />
                        </div>
                        <div>
                          <Label>Relation</Label>
                          <Input value={studentDetails.emergency_contact_relation || "Not provided"} disabled />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Status Tab */}
          <TabsContent value="status" className="space-y-4">
            <StudentStatusDetail studentId={studentId} />
          </TabsContent>

          {/* Applications Tab */}
          <TabsContent value="applications" className="space-y-4">
            {applications.map((app) => {
              const appMilestones = milestones.filter(m => m.application_id === app.id);
              return (
                <Card key={app.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg">{app.university}</h3>
                        <p className="text-sm text-muted-foreground">{app.program}</p>
                      </div>
                      <Badge className={getStatusColor(app.status)}>
                        {app.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => {
                        setSelectedAppId(app.id);
                        setShowMilestoneModal(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Important Date
                    </Button>

                    {appMilestones.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <h4 className="text-sm font-semibold">Important Dates:</h4>
                        {appMilestones.map((milestone) => (
                          <div key={milestone.id} className="flex items-center gap-2 text-sm">
                            {milestone.is_completed ? (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                              <Clock className="h-4 w-4 text-blue-500" />
                            )}
                            <span>{new Date(milestone.milestone_date).toLocaleDateString()}</span>
                            <span>-</span>
                            <span>{milestone.title}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {app.notes && (
                      <p className="text-sm text-muted-foreground mt-2">📝 {app.notes}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      Created: {new Date(app.created_at).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
            {applications.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No applications yet</p>
            )}
          </TabsContent>

          {/* Important Dates Tab */}
          <TabsContent value="dates" className="space-y-4">
            {applications.map((app) => {
              const appMilestones = milestones.filter(m => m.application_id === app.id);
              if (appMilestones.length === 0) return null;
              
              return (
                <Card key={app.id}>
                  <CardHeader>
                    <CardTitle className="text-base">{app.university} - {app.program}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {appMilestones.map((milestone) => (
                      <div key={milestone.id} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/20">
                        <div className="flex-shrink-0 mt-1">
                          {milestone.is_completed ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : (
                            <Clock className="h-5 w-5 text-blue-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold">{milestone.title}</span>
                            <Badge variant="outline" className="text-xs">
                              {milestone.milestone_type.replace(/_/g, " ")}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            📅 {new Date(milestone.milestone_date).toLocaleDateString('en-US', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </p>
                          {milestone.description && (
                            <p className="text-sm mt-1">{milestone.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
            {milestones.length === 0 && (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground py-8">
                    No important dates set yet. Add dates from the Applications tab.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Payment Records</CardTitle>
                <Button onClick={() => setShowPaymentModal(true)} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Payment
                </Button>
              </CardHeader>
              <CardContent>
                {student.plan && (
                  <div className="mb-4 p-3 bg-muted rounded-md">
                    <p className="font-semibold mb-1">Current Plan: {student.plan.toUpperCase()}</p>
                    {student.plan === "comfort" && (
                      <p className="text-sm">2,000,000 UZS upfront + 2,000,000 UZS after acceptance</p>
                    )}
                    {student.plan === "special" && (
                      <p className="text-sm">3,000,000 UZS upfront + 2,000,000 UZS after acceptance</p>
                    )}
                    {student.plan === "vip" && (
                      <p className="text-sm">65,300,000 UZS ($5,000) paid upfront</p>
                    )}
                  </div>
                )}
                
                <div className="space-y-3">
                  {payments.map((payment) => (
                    <div key={payment.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <DollarSign className="h-4 w-4" />
                            <span className="font-semibold text-lg">
                              {Number(payment.amount).toLocaleString()} UZS
                            </span>
                            <Badge 
                              variant={
                                payment.status === 'paid' ? 'default' : 
                                payment.status === 'refunded' ? 'secondary' : 
                                payment.status === 'overdue' ? 'destructive' : 
                                'outline'
                              }
                            >
                              {payment.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground capitalize">
                            {payment.payment_type.replace(/_/g, " ")}
                          </p>
                        </div>
                      </div>
                      
                      {payment.payment_method && (
                        <p className="text-sm mb-1">Method: {payment.payment_method}</p>
                      )}
                      
                      {payment.due_date && (
                        <p className="text-sm mb-1">
                          Due: {new Date(payment.due_date).toLocaleDateString()}
                        </p>
                      )}
                      
                      {payment.payment_date && (
                        <p className="text-sm mb-1">
                          Paid: {new Date(payment.payment_date).toLocaleDateString()}
                        </p>
                      )}
                      
                      {payment.cheque_url && (
                        <a 
                          href={payment.cheque_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline flex items-center gap-1 mt-2"
                        >
                          <Download className="h-3 w-3" />
                          View Receipt/Cheque
                        </a>
                      )}
                      
                      {payment.notes && (
                        <p className="text-sm text-muted-foreground mt-2 italic">
                          {payment.notes}
                        </p>
                      )}
                    </div>
                  ))}
                  
                  {payments.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      No payment records yet
                    </p>
                  )}
                </div>

                {payments.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Total Paid</p>
                        <p className="font-semibold text-lg text-green-600">
                          {payments
                            .filter(p => p.status === 'paid' && p.payment_type !== 'refund')
                            .reduce((sum, p) => sum + Number(p.amount), 0)
                            .toLocaleString()} UZS
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Pending</p>
                        <p className="font-semibold text-lg text-yellow-600">
                          {payments
                            .filter(p => p.status === 'pending')
                            .reduce((sum, p) => sum + Number(p.amount), 0)
                            .toLocaleString()} UZS
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Refunded</p>
                        <p className="font-semibold text-lg text-blue-600">
                          {payments
                            .filter(p => p.payment_type === 'refund' || p.status === 'refunded')
                            .reduce((sum, p) => sum + Number(p.amount), 0)
                            .toLocaleString()} UZS
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add New Note</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Write a note about this student..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    rows={3}
                  />
                </div>
                <Button onClick={handleAddNote} className="mt-2" size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Note
                </Button>
              </CardContent>
            </Card>

            {notes.map((note) => (
              <Card key={note.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span className="font-medium">{note.author?.full_name}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(note.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm">{note.content}</p>
                  {note.is_important && (
                    <Badge variant="destructive" className="mt-2">Important</Badge>
                  )}
                </CardContent>
              </Card>
            ))}
            {notes.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No notes yet</p>
            )}
          </TabsContent>

          {/* Calls Tab */}
          <TabsContent value="calls" className="space-y-4">
            {calls.map((call) => (
              <Card key={call.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        <span className="font-medium">{call.phone_number}</span>
                        <Badge variant={call.direction === "inbound" ? "default" : "secondary"}>
                          {call.direction}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Staff: {call.staff?.full_name}
                      </p>
                      {call.duration && (
                        <p className="text-sm">Duration: {call.duration}s</p>
                      )}
                      {call.notes && (
                        <p className="text-sm text-muted-foreground">📝 {call.notes}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {new Date(call.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {calls.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No call records yet</p>
            )}
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Upload Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    dragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg font-medium mb-2">
                    {dragActive ? 'Drop files here' : 'Drag & drop files here'}
                  </p>
                  <p className="text-sm text-muted-foreground mb-4">or</p>
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    disabled={uploading}
                  >
                    {uploading ? 'Uploading...' : 'Browse Files'}
                  </Button>
                  <input
                    id="file-upload"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files)}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
                  />
                  <p className="text-xs text-muted-foreground mt-4">
                    Supported: PDF, Word, Excel, Images (Max 50MB per file)
                  </p>
                </div>
              </CardContent>
            </Card>

            {documents.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Uploaded Documents ({documents.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-secondary/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileText className="h-8 w-8 text-primary flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">
                              {doc.file_url.split('/').pop()?.split('-').slice(1).join('-') || 'Document'}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Badge variant="outline" className="text-xs">
                                {doc.document_type}
                              </Badge>
                              <span>•</span>
                              <span>{new Date(doc.uploaded_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(doc.file_url, '_blank')}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteDocument(doc.id, doc.file_url)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {documents.length === 0 && (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground py-8">
                    No documents uploaded yet. Drag & drop or browse to upload.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Comments Tab */}
          <TabsContent value="comments">
            <CommentSection entityType="student" entityId={studentId || ""} />
          </TabsContent>
        </Tabs>
      </DialogContent>

      {selectedAppId && (
        <AddMilestoneModal
          open={showMilestoneModal}
          onOpenChange={setShowMilestoneModal}
          onSuccess={() => {
            loadStudentData();
            onUpdate();
          }}
          applicationId={selectedAppId}
        />
      )}

      {studentId && (
        <AddPaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          studentId={studentId}
          studentPlan={student?.plan}
          contractDate={student?.contract_date}
          onPaymentAdded={() => {
            loadStudentData();
            onUpdate();
          }}
        />
      )}
    </Dialog>
  );
}
