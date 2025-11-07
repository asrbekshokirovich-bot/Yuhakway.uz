import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Users, 
  FileCheck, 
  Search, 
  Phone, 
  Calendar, 
  MessageSquare,
  Plus,
  Filter,
  Mail,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  School,
  Building2,
  DollarSign
} from "lucide-react";
import { UniversityCard } from "@/components/crm/UniversityCard";
import { AddUniversityModal } from "@/components/crm/AddUniversityModal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useUserRole } from "@/hooks/useUserRole";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import logoFull from "@/assets/logo-yuhakway.png";
import StudentDetailModal from "@/components/crm/StudentDetailModal";
import AddTaskModal from "@/components/crm/AddTaskModal";
import AddStudentModal from "@/components/crm/AddStudentModal";
import AddApplicationModal from "@/components/crm/AddApplicationModal";
import FinanceDashboard from "@/components/crm/FinanceDashboard";
import AnalyticsDashboard from "@/components/crm/AnalyticsDashboard";
import { CRMSidebar } from "@/components/crm/CRMSidebar";
import { OverviewDashboard } from "@/components/crm/OverviewDashboard";
import { MessagesTab } from "@/components/crm/MessagesTab";
import { CallsTab } from "@/components/crm/CallsTab";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { SettingsTab } from "@/components/crm/SettingsTab";
import { StaffManagementTab } from "@/components/crm/StaffManagementTab";
import { CommentSection } from "@/components/crm/CommentSection";
import { MentionsNotification } from "@/components/crm/MentionsNotification";
import { DeliveryTab } from "@/components/crm/DeliveryTab";
import { StaffCalendar } from "@/components/crm/StaffCalendar";
import { ShowcaseVideosTab } from "@/components/crm/HomepageManagementTab";
import { StudentStatusTracker } from "@/components/crm/StudentStatusTracker";
import { UniversityStudentsModal } from "@/components/crm/UniversityStudentsModal";

const CRMDashboard = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [calls, setCalls] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [documentStatusFilter, setDocumentStatusFilter] = useState<string>("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("all");
  const [universityFilter, setUniversityFilter] = useState<string>("all");
  const [applicationStatusFilter, setApplicationStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [showAddAppModal, setShowAddAppModal] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [universities, setUniversities] = useState<any[]>([]);
  const [universityStats, setUniversityStats] = useState<{ [key: string]: { students: number; milestones: number } }>({});
  const [showAddUniversityModal, setShowAddUniversityModal] = useState(false);
  const [showUniversityStudentsModal, setShowUniversityStudentsModal] = useState(false);
  const [selectedUniversityId, setSelectedUniversityId] = useState<string | null>(null);
  const [selectedUniversityName, setSelectedUniversityName] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { isAdmin, isCounselor, isFinanceManager, loading: roleLoading } = useUserRole(user?.id);

  useEffect(() => {
    loadData();
    loadUniversities(); // Load universities for student cards
    if (activeTab === "universities") {
      loadUniversities();
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const loadData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      setUser(session.user);

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      setProfile(profileData);

      // Load only confirmed students (not leads)
      const { data: studentsData } = await supabase
        .from("profiles")
        .select(`
          *,
          student_details(*),
          applications!applications_student_id_fkey(count, status, university_id),
          documents!documents_student_id_fkey(count),
          student_status_tracking(*)
        `)
        .eq("role", "student")
        .eq("is_lead", false)
        .order("created_at", { ascending: false });

      setStudents(studentsData || []);

      // Load all applications with student info
      const { data: appsData } = await supabase
        .from("applications")
        .select(`
          *,
          student:profiles!applications_student_id_fkey(full_name, email, phone),
          counselor:profiles!applications_counselor_id_fkey(full_name)
        `)
        .order("created_at", { ascending: false });

      setApplications(appsData || []);

      // Load reminders assigned to current user
      const { data: remindersData } = await supabase
        .from("reminders")
        .select(`
          *,
          student:profiles!reminders_student_id_fkey(full_name),
          assignedTo:profiles!reminders_assigned_to_fkey(full_name),
          task_assignees(
            user_id,
            user:profiles(full_name, role)
          ),
          subtasks(
            id,
            title,
            description,
            is_completed
          )
        `)
        .or(`assigned_to.eq.${session.user.id},created_by.eq.${session.user.id}`)
        .eq("status", "pending")
        .order("due_date", { ascending: true });

      setReminders(remindersData || []);

      // Load recent call records
      const { data: callsData } = await supabase
        .from("call_records")
        .select(`
          *,
          student:profiles!call_records_student_id_fkey(full_name, phone),
          staff:profiles!call_records_staff_id_fkey(full_name)
        `)
        .order("created_at", { ascending: false})
        .limit(50);

      setCalls(callsData || []);
    } catch (error: any) {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUniversities = async () => {
    try {
      // Load universities
      const { data: univData, error: univError } = await supabase
        .from("universities")
        .select("*")
        .eq("is_active", true)
        .order("name_en", { ascending: true });

      if (univError) throw univError;
      setUniversities(univData || []);

      // Load stats for each university
      const stats: { [key: string]: { students: number; milestones: number } } = {};
      
      for (const univ of univData || []) {
        // Count students
        const { count: studentCount } = await supabase
          .from("applications")
          .select("*", { count: "exact", head: true })
          .eq("university_id", univ.id);

        // Count milestones
        const { count: milestoneCount } = await supabase
          .from("university_milestones")
          .select("*", { count: "exact", head: true })
          .eq("university_id", univ.id);

        stats[univ.id] = {
          students: studentCount || 0,
          milestones: milestoneCount || 0,
        };
      }

      setUniversityStats(stats);
    } catch (error) {
      console.error("Error loading universities:", error);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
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
    return colors[status] || "default";
  };

  const getStatusLabel = (status: string) => {
    return status.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const getPriorityColor = (priority: string) => {
    const colors: { [key: string]: "default" | "secondary" | "destructive" } = {
      low: "secondary",
      medium: "default",
      high: "destructive",
    };
    return colors[priority] || "default";
  };

  const handleAssignUniversity = async (studentId: string, universityId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click event
    
    try {
      const { error } = await supabase.from("applications").insert({
        student_id: studentId,
        university_id: universityId,
        status: "inquiry",
      });

      if (error) throw error;

      toast({
        title: t('common.success'),
        description: t('toast.universityAssigned'),
      });

      loadData(); // Reload to show updated applications
    } catch (error: any) {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Role-based access control
  if (!roleLoading && !isAdmin && !isCounselor && !isFinanceManager) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>{t('crm.accessDenied')}</CardTitle>
            <CardDescription>
              {t('crm.noPermission')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/dashboard")}>
              {t('crm.goToStudentDashboard')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground text-lg">{t('crm.loadingDashboard')}</p>
        </div>
      </div>
    );
  }

  const filteredStudents = students.filter(s => {
    // First filter by search term
    const matchesSearch = s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone?.includes(searchTerm);
    
    if (!matchesSearch) return false;
    
    // Filter by university
    if (universityFilter !== "all") {
      const hasUniversity = s.applications?.some((app: any) => 
        app.university_id === universityFilter
      );
      if (!hasUniversity) return false;
    }
    
    // Filter by application status (accepted, pending, rejected)
    if (applicationStatusFilter !== "all") {
      const hasMatchingStatus = s.applications?.some((app: any) => {
        if (applicationStatusFilter === "accepted") {
          return ['offer_received', 'visa_approved', 'completed'].includes(app.status);
        } else if (applicationStatusFilter === "rejected") {
          return app.status === 'rejected';
        } else if (applicationStatusFilter === "pending") {
          return !['offer_received', 'visa_approved', 'completed', 'rejected'].includes(app.status);
        }
        return false;
      });
      if (!hasMatchingStatus) return false;
    }
    
    const status = s.student_status_tracking?.[0];
    
    // Filter by document status
    if (documentStatusFilter !== "all") {
      if (!status && documentStatusFilter !== "pending_documents") return false;
      
      switch (documentStatusFilter) {
        case "apostille_ready":
          if (!status?.apostille_ready) return false;
          break;
        case "documents_collected":
          if (!status?.documents_collected) return false;
          break;
        case "documents_translated":
          if (!status?.documents_translated) return false;
          break;
        case "all_documents_ready":
          if (!status?.apostille_ready || !status?.documents_collected || !status?.documents_translated) return false;
          break;
        case "pending_documents":
          if (status && (status.apostille_ready && status.documents_collected && status.documents_translated)) return false;
          break;
      }
    }
    
    // Filter by payment status
    if (paymentStatusFilter !== "all") {
      if (!status && paymentStatusFilter !== "pending_payment") return false;
      
      switch (paymentStatusFilter) {
        case "initial_payment_paid":
          if (!status?.initial_payment_paid) return false;
          break;
        case "tuition_paid":
          if (!status?.tuition_paid) return false;
          break;
        case "full_payment_completed":
          if (!status?.full_payment_completed) return false;
          break;
        case "pending_payment":
          if (status && status.initial_payment_paid) return false;
          break;
      }
    }
    
    return true;
  });

  const filteredApplications = applications.filter(app =>
    app.student?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.university?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.program?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-background overflow-hidden w-full">
        {/* Sidebar */}
        <CRMSidebar 
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onSignOut={handleSignOut}
          isAdmin={isAdmin}
          isFinanceManager={isFinanceManager}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Header Bar */}
          <header className="glass-effect h-20 border-b border-border/50 flex items-center justify-between px-6 flex-shrink-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-10 w-10 rounded-lg hover:bg-primary/10 transition-all border border-border/50 shadow-sm hover:shadow-md hover:border-primary/30" />
              <div className="h-8 w-px bg-border/50" />
              <img src={logoFull} alt="Yuhakway Logo" className="h-12 w-auto" />
              <div className="border-l border-border/50 pl-4">
                <h1 className="text-lg font-semibold capitalize">{
                  ({
                    overview: t('crm.overview'),
                    calendar: t('crm.calendar'),
                    students: t('crm.students'),
                    universities: t('crm.universities.title'),
                    applications: t('crm.applications.title'),
                    tasks: t('crm.tasks.title'),
                    videocalls: 'Video & Audio Calls',
                    communications: t('crm.messages'),
                    calls: t('crm.calls.title'),
                    delivery: t('crm.delivery'),
                    finance: t('crm.finance'),
                    analytics: t('crm.analytics'),
                    staff: t('crm.staff'),
                    settings: t('crm.settings'),
                  } as Record<string, string>)[activeTab] || activeTab
                }</h1>
                <p className="text-xs text-muted-foreground">{profile?.full_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MentionsNotification />
              <LanguageSwitcher />
              <div className="h-6 w-px bg-border/50" />
              <Badge variant="outline" className="capitalize font-medium px-3 py-1">
                {profile?.role}
              </Badge>
            </div>
          </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-6 section-pattern">
          {activeTab === "overview" && (
            <OverviewDashboard 
              studentsCount={students.length}
              applicationsCount={applications.length}
              tasksCount={reminders.length}
              callsCount={calls.filter(c => 
                new Date(c.created_at).toDateString() === new Date().toDateString()
              ).length}
              onNavigateToStudents={() => setActiveTab("students")}
              onNavigateToApplications={() => setActiveTab("applications")}
              onNavigateToTasks={() => setActiveTab("tasks")}
              onNavigateToCalls={() => setActiveTab("calls")}
              onAddStudent={() => setShowAddStudentModal(true)}
              onAddApplication={() => setShowAddAppModal(true)}
              onAddTask={() => setShowTaskModal(true)}
              onLogCall={() => setActiveTab("calls")}
            />
          )}

          {activeTab === "calendar" && user && (
            <StaffCalendar userId={user.id} />
          )}

          {activeTab === "students" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{t('crm.students.title')}</h2>
                  <p className="text-muted-foreground">{t('crm.students.manage')}</p>
                </div>
                <Button onClick={() => setShowAddStudentModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('crm.students.add')}
                </Button>
              </div>

              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t('crm.students.search')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                <Select value={universityFilter} onValueChange={setUniversityFilter}>
                  <SelectTrigger className="w-[200px]">
                    <Building2 className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="University" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Universities</SelectItem>
                    {universities.map(uni => (
                      <SelectItem key={uni.id} value={uni.id}>{uni.name_en}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={applicationStatusFilter} onValueChange={setApplicationStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="App Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="accepted">✅ Accepted</SelectItem>
                    <SelectItem value="pending">⏳ Pending</SelectItem>
                    <SelectItem value="rejected">❌ Rejected</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={documentStatusFilter} onValueChange={setDocumentStatusFilter}>
                  <SelectTrigger className="w-[200px]">
                    <FileText className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Documents" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Documents</SelectItem>
                    <SelectItem value="apostille_ready">✅ Apostille Ready</SelectItem>
                    <SelectItem value="documents_collected">✅ Documents Collected</SelectItem>
                    <SelectItem value="documents_translated">✅ Documents Translated</SelectItem>
                    <SelectItem value="all_documents_ready">✅ All Docs Ready</SelectItem>
                    <SelectItem value="pending_documents">⏳ Pending Docs</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                  <SelectTrigger className="w-[200px]">
                    <DollarSign className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Payments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Payments</SelectItem>
                    <SelectItem value="initial_payment_paid">✅ Initial Paid</SelectItem>
                    <SelectItem value="tuition_paid">✅ Tuition Paid</SelectItem>
                    <SelectItem value="full_payment_completed">✅ Full Payment</SelectItem>
                    <SelectItem value="pending_payment">⏳ Pending Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredStudents.map((student) => (
                  <Card
                    key={student.id}
                    className="card-hover cursor-pointer transition-all hover:shadow-lg border-border/50"
                    onClick={() => {
                      setSelectedStudentId(student.id);
                      setShowStudentModal(true);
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
                            <p className="text-xs text-muted-foreground mt-1">{student.email}</p>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">{student.phone || t('crm.students.noPhone')}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        {student.applications && student.applications.length > 0 && (
                          <div className="flex items-center gap-2">
                            <FileCheck className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">
                              {student.applications[0].count} {student.applications[0].count === 1 ? t('crm.students.app') : t('crm.students.apps')}
                            </span>
                          </div>
                        )}
                        {student.documents && student.documents.length > 0 && (
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">
                              {student.documents[0].count} {student.documents[0].count === 1 ? t('crm.students.doc') : t('crm.students.docs')}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="pt-2 border-t">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{t('crm.students.joined')} {new Date(student.created_at).toLocaleDateString()}</span>
                          {student.office_location && (
                            <Badge variant="outline" className="text-xs">
                              {student.office_location}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      {/* University Assignment */}
                      <div className="pt-3 border-t" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2 mb-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{t('crm.students.assignUniversity')}</span>
                        </div>
                        <Select 
                          onValueChange={(value) => handleAssignUniversity(student.id, value, {} as React.MouseEvent)}
                        >
                          <SelectTrigger className="w-full bg-background border-border hover:border-primary transition-colors z-50">
                            <SelectValue placeholder={t('crm.students.selectUniversity')} />
                          </SelectTrigger>
                          <SelectContent className="bg-popover border-border z-[100]">
                            {universities.map((uni) => (
                              <SelectItem 
                                key={uni.id} 
                                value={uni.id}
                                className="cursor-pointer hover:bg-accent"
                              >
                                {uni.name_en}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Student Status Tracking */}
                      <div onClick={(e) => e.stopPropagation()}>
                        <StudentStatusTracker studentId={student.id} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === "universities" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{t('crm.universities.title')}</h2>
                  <p className="text-muted-foreground">
                    {t('crm.universities.description')}
                  </p>
                </div>
                <Button onClick={() => setShowAddUniversityModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('crm.universities.add')}
                </Button>
              </div>

              {universities.length === 0 ? (
                <Card className="glass-dark border-border/50">
                  <CardContent className="py-16 text-center">
                    <School className="h-20 w-20 text-muted-foreground/50 mx-auto mb-6" />
                    <h3 className="text-2xl font-semibold mb-3">{t('crm.universities.noUniversities')}</h3>
                    <p className="text-muted-foreground text-lg mb-6 max-w-md mx-auto">
                      {t('crm.universities.noUniversitiesDesc')}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {universities.map((university) => (
                    <UniversityCard
                      key={university.id}
                      university={university}
                      studentCount={universityStats[university.id]?.students || 0}
                      milestoneCount={universityStats[university.id]?.milestones || 0}
                      students={students}
                      onRefresh={loadUniversities}
                      onViewStudents={(uniId, uniName) => {
                        setSelectedUniversityId(uniId);
                        setSelectedUniversityName(uniName);
                        setShowUniversityStudentsModal(true);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "applications" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{t('crm.applications.title')}</h2>
                  <p className="text-muted-foreground">{t('crm.applications.track')}</p>
                </div>
                <Button onClick={() => setShowAddAppModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('crm.applications.new')}
                </Button>
              </div>

              <Card>
                <CardHeader>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={t('crm.applications.search')}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {filteredApplications.map((app) => (
                      <div key={app.id} className="p-4 border rounded-lg hover:bg-secondary/50 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold">{app.university || t('crm.applications.universityNotSet')}</h4>
                            <p className="text-sm text-muted-foreground">{app.program || t('crm.applications.programNotSet')}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {t('crm.applications.student')}: {app.student?.full_name}
                            </p>
                          </div>
                          <Badge variant={getStatusColor(app.status) as any}>
                            {getStatusLabel(app.status)}
                          </Badge>
                        </div>
                        {app.notes && (
                          <p className="text-sm text-muted-foreground mt-2 p-2 bg-muted rounded">
                            {app.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{t('crm.tasks.title')}</h2>
                  <p className="text-muted-foreground">{t('crm.tasks.manage')}</p>
                </div>
                <Button onClick={() => setShowTaskModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('crm.tasks.add')}
                </Button>
              </div>

              <div className="grid gap-4">
                {reminders.map((reminder) => (
                  <Card key={reminder.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{reminder.title}</h4>
                            <Badge variant={getPriorityColor(reminder.priority)}>
                              {reminder.priority}
                            </Badge>
                          </div>
                          {reminder.description && (
                            <p className="text-sm text-muted-foreground">{reminder.description}</p>
                          )}
                          
                          {/* Assignees */}
                          {reminder.task_assignees && reminder.task_assignees.length > 0 && (
                            <div className="flex items-center gap-2 mt-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <div className="flex flex-wrap gap-1">
                                {reminder.task_assignees.map((assignee: any) => (
                                  <Badge key={assignee.user_id} variant="outline" className="text-xs">
                                    {assignee.user?.full_name}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {/* Subtasks */}
                          {reminder.subtasks && reminder.subtasks.length > 0 && (
                            <div className="mt-3 space-y-1 p-2 bg-muted/30 rounded">
                              <p className="text-xs font-medium text-muted-foreground">
                                {t('crm.tasks.subtasks')} ({reminder.subtasks.filter((s: any) => s.is_completed).length}/{reminder.subtasks.length})
                              </p>
                              {reminder.subtasks.map((subtask: any) => (
                                <div key={subtask.id} className="flex items-start gap-2 text-sm">
                                  <CheckCircle2 
                                    className={`h-4 w-4 mt-0.5 flex-shrink-0 ${subtask.is_completed ? 'text-primary' : 'text-muted-foreground'}`} 
                                  />
                                  <span className={subtask.is_completed ? 'line-through text-muted-foreground' : ''}>
                                    {subtask.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(reminder.due_date).toLocaleDateString()}
                            </span>
                            {reminder.student && (
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {reminder.student.full_name}
                              </span>
                            )}
                          </div>
                          
                          {/* Task Comments Section */}
                          <div className="mt-4 pt-4 border-t">
                            <CommentSection entityType="task" entityId={reminder.id} />
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          {t('crm.tasks.complete')}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === "calls" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{t('crm.calls.title')}</h2>
                  <p className="text-muted-foreground">{t('crm.calls.track')}</p>
                </div>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  {t('crm.calls.log')}
                </Button>
              </div>

              <div className="grid gap-4">
                {calls.map((call) => (
                  <Card key={call.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-primary" />
                            <span className="font-medium">{call.phone_number}</span>
                            <Badge variant="outline">{call.direction}</Badge>
                          </div>
                          {call.student && (
                            <p className="text-sm text-muted-foreground">
                              {t('crm.calls.student')}: {call.student.full_name}
                            </p>
                          )}
                          {call.notes && (
                            <p className="text-sm mt-2">{call.notes}</p>
                          )}
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {new Date(call.created_at).toLocaleString()}
                            {call.duration && <span>• {call.duration}s</span>}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === "videocalls" && (
            <CallsTab />
          )}

          {activeTab === "communications" && (
            <MessagesTab />
          )}

          {activeTab === "delivery" && (
            <DeliveryTab />
          )}

          {activeTab === "videos" && isAdmin && (
            <ShowcaseVideosTab />
          )}

          {activeTab === "finance" && (
            <>
              {(isAdmin || isFinanceManager) ? (
                <FinanceDashboard />
              ) : (
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center py-12">
                      <DollarSign className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-xl font-semibold mb-2">{t('crm.finance.restricted')}</h3>
                      <p className="text-muted-foreground mb-4">
                        {t('crm.finance.noPermission')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {t('crm.finance.adminOnly')}
                        <br />
                        {t('crm.finance.contactAdmin')}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {activeTab === "analytics" && (
            <AnalyticsDashboard />
          )}

          {activeTab === "staff" && isAdmin && (
            <StaffManagementTab />
          )}

          {activeTab === "settings" && (
            <SettingsTab profile={profile} onProfileUpdate={loadData} />
          )}
        </main>
        </div>
      </div>

      {/* Modals */}
      <StudentDetailModal
        open={showStudentModal}
        onOpenChange={(open) => {
          setShowStudentModal(open);
          if (!open) setSelectedStudentId(null);
        }}
        studentId={selectedStudentId}
        onUpdate={loadData}
      />

      <AddTaskModal
        open={showTaskModal}
        onOpenChange={setShowTaskModal}
        onSuccess={loadData}
      />

      <AddStudentModal
        open={showAddStudentModal}
        onOpenChange={setShowAddStudentModal}
        onSuccess={loadData}
      />

      <AddApplicationModal
        open={showAddAppModal}
        onOpenChange={setShowAddAppModal}
        onSuccess={loadData}
      />

      <AddUniversityModal
        open={showAddUniversityModal}
        onOpenChange={setShowAddUniversityModal}
        onSuccess={() => {
          loadUniversities();
          setShowAddUniversityModal(false);
        }}
      />

      <UniversityStudentsModal
        open={showUniversityStudentsModal}
        onOpenChange={setShowUniversityStudentsModal}
        universityId={selectedUniversityId}
        universityName={selectedUniversityName}
        onStudentClick={(studentId) => {
          setSelectedStudentId(studentId);
          setShowStudentModal(true);
        }}
      />
    </SidebarProvider>
  );
};

export default CRMDashboard;
