import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GraduationCap, FileText, CheckCircle2, Clock, AlertCircle, LogOut, School, BookOpen, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ApplicationCalendar } from "@/components/dashboard/ApplicationCalendar";
import logoFull from "@/assets/logo-yuhakway.png";
const StudentDashboard = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  useEffect(() => {
    loadUserData();
    const {
      data: {
        subscription
      }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);
  const loadUserData = async () => {
    try {
      const {
        data: {
          session
        }
      } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUser(session.user);
      const {
        data: profileData
      } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
      setProfile(profileData);
      const {
        data: appsData
      } = await supabase.from("applications").select("*").eq("student_id", session.user.id).order("created_at", {
        ascending: false
      });
      setApplications(appsData || []);
    } catch (error: any) {
      toast({
        title: "Error loading data",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };
  const getStatusColor = (status: string) => {
    const colors: {
      [key: string]: string;
    } = {
      inquiry: "bg-blue-500",
      application_submitted: "bg-yellow-500",
      documents_pending: "bg-orange-500",
      under_review: "bg-purple-500",
      offer_received: "bg-green-500",
      visa_applied: "bg-teal-500",
      visa_approved: "bg-emerald-500",
      completed: "bg-primary",
      rejected: "bg-destructive"
    };
    return colors[status] || "bg-gray-500";
  };
  const getStatusLabel = (status: string) => {
    return status.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const getProgressPercentage = (status: string) => {
    const statusMap: { [key: string]: number } = {
      inquiry: 12,
      application_submitted: 25,
      documents_pending: 37,
      under_review: 50,
      offer_received: 62,
      visa_applied: 75,
      visa_approved: 87,
      completed: 100,
      rejected: 0
    };
    return statusMap[status] || 0;
  };

  const getDocumentStatus = (status: string) => {
    if (status === 'documents_pending') return 'pending';
    if (['under_review', 'application_submitted'].includes(status)) return 'reviewing';
    if (['offer_received', 'visa_applied', 'visa_approved', 'completed'].includes(status)) return 'approved';
    return 'not-started';
  };
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">{t('dashboard.loadingDashboard')}</p>
        </div>
      </div>;
  }
  return <div className="min-h-screen bg-gradient-to-b from-background via-secondary/20 to-background">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-border/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={logoFull} alt="Yuhakway Logo" className="h-14 w-auto" />
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <LanguageSwitcher />
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {profile?.full_name}
              </span>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-2" />
                {t('dashboard.signOut')}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in-up">
          <h2 className="text-3xl sm:text-4xl font-bold mb-2 text-gradient">{t('dashboard.myApplications')}</h2>
          <p className="text-muted-foreground text-lg">{t('dashboard.trackProgress')}</p>
        </div>

        <Tabs defaultValue="applications" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="applications" className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4" />
              {t('dashboard.applications')}
            </TabsTrigger>
            <TabsTrigger value="calendar" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {t('dashboard.calendar.tab')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="applications" className="space-y-6">

        {/* Applications Tracking */}
        {applications.length === 0 ? (
          <Card className="glass-dark border-border/50">
            <CardContent className="py-16 text-center">
              <GraduationCap className="h-20 w-20 text-muted-foreground/50 mx-auto mb-6" />
              <h3 className="text-2xl font-semibold mb-3">{t('dashboard.noApplications')}</h3>
              <p className="text-muted-foreground text-lg mb-6 max-w-md mx-auto">
                {t('dashboard.contactCounselor')}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {applications.map((app, index) => (
              <Card 
                key={app.id} 
                className="glass-dark border-border/50 hover:shadow-glow transition-all duration-500 smooth-hover"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader className="border-b border-border/30">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <School className="h-6 w-6 text-primary" />
                        <CardTitle className="text-2xl">{app.university || t('dashboard.universityNotSet')}</CardTitle>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <BookOpen className="h-4 w-4" />
                        <CardDescription className="text-base">
                          {app.program || t('dashboard.programNotSet')}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge className={`${getStatusColor(app.status)} text-sm px-4 py-1.5`}>
                      {getStatusLabel(app.status)}
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-6 space-y-6">
                  {/* Application Progress */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold flex items-center gap-2">
                        <GraduationCap className="h-5 w-5 text-primary" />
                        {t('dashboard.applicationProgress')}
                      </h4>
                      <span className="text-sm font-medium text-primary">
                        {getProgressPercentage(app.status)}%
                      </span>
                    </div>
                    <Progress value={getProgressPercentage(app.status)} className="h-3" />
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <div className={`h-2 w-2 rounded-full ${getProgressPercentage(app.status) >= 12 ? 'bg-primary' : 'bg-muted'}`} />
                        {t('dashboard.steps.inquiry')}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className={`h-2 w-2 rounded-full ${getProgressPercentage(app.status) >= 25 ? 'bg-primary' : 'bg-muted'}`} />
                        {t('dashboard.steps.submitted')}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className={`h-2 w-2 rounded-full ${getProgressPercentage(app.status) >= 50 ? 'bg-primary' : 'bg-muted'}`} />
                        {t('dashboard.steps.review')}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className={`h-2 w-2 rounded-full ${getProgressPercentage(app.status) >= 62 ? 'bg-primary' : 'bg-muted'}`} />
                        {t('dashboard.steps.offer')}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className={`h-2 w-2 rounded-full ${getProgressPercentage(app.status) >= 75 ? 'bg-primary' : 'bg-muted'}`} />
                        {t('dashboard.steps.visa')}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className={`h-2 w-2 rounded-full ${getProgressPercentage(app.status) >= 100 ? 'bg-primary' : 'bg-muted'}`} />
                        {t('dashboard.steps.complete')}
                      </span>
                    </div>
                  </div>

                  {/* Document Status */}
                  <div className="p-4 rounded-lg bg-secondary/30 border border-border/30">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      Document Status
                    </h4>
                    <div className="space-y-2">
                      {getDocumentStatus(app.status) === 'not-started' && (
                        <div className="flex items-center gap-2 text-sm">
                          <AlertCircle className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Documents not yet submitted</span>
                        </div>
                      )}
                      {getDocumentStatus(app.status) === 'pending' && (
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-yellow-500" />
                          <span className="text-yellow-600 dark:text-yellow-400">Documents pending review</span>
                        </div>
                      )}
                      {getDocumentStatus(app.status) === 'reviewing' && (
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-blue-500" />
                          <span className="text-blue-600 dark:text-blue-400">Documents under review</span>
                        </div>
                      )}
                      {getDocumentStatus(app.status) === 'approved' && (
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                          <span className="text-green-600 dark:text-green-400">Documents approved</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Application Stage Details */}
                  <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                    <h4 className="font-semibold mb-2 text-primary">Current Stage</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {app.status === 'inquiry' && 'Your inquiry has been received. Our counselor will contact you soon.'}
                      {app.status === 'application_submitted' && 'Your application has been submitted to the university. Waiting for initial review.'}
                      {app.status === 'documents_pending' && 'Please submit the required documents to proceed with your application.'}
                      {app.status === 'under_review' && 'Your application is currently being reviewed by the university admissions team.'}
                      {app.status === 'offer_received' && 'Congratulations! You have received an offer from the university.'}
                      {app.status === 'visa_applied' && 'Visa application has been submitted. Awaiting approval.'}
                      {app.status === 'visa_approved' && 'Great news! Your visa has been approved. Prepare for your journey.'}
                      {app.status === 'completed' && 'Application process completed successfully. Welcome to your new journey!'}
                      {app.status === 'rejected' && 'Unfortunately, this application was not successful. Contact your counselor for alternatives.'}
                    </p>
                  </div>

                  {/* Notes from Counselor */}
                  {app.notes && (
                    <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
                      <h4 className="font-semibold mb-2 text-sm text-muted-foreground">Notes from Counselor</h4>
                      <p className="text-sm leading-relaxed">{app.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
          </TabsContent>

          <TabsContent value="calendar">
            <ApplicationCalendar userId={user?.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>;
};
export default StudentDashboard;