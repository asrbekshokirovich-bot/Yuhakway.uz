import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Phone,
  MessageSquare
} from "lucide-react";

export default function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("30");
  const [stats, setStats] = useState<any>({
    totalStudents: 0,
    newStudents: 0,
    totalApplications: 0,
    successRate: 0,
    pendingApplications: 0,
    acceptedApplications: 0,
    rejectedApplications: 0,
    totalCalls: 0,
    avgCallDuration: 0,
    applicationsByStatus: {},
    applicationsByUniversity: {},
    monthlyTrend: []
  });

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    try {
      const daysAgo = parseInt(timeRange);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysAgo);

      // Load students
      const { data: allStudents } = await supabase
        .from("profiles")
        .select("*");

      const { data: newStudents } = await supabase
        .from("profiles")
        .select("*")
        .gte("created_at", cutoffDate.toISOString());

      // Load applications
      const { data: applications } = await supabase
        .from("applications")
        .select("*");

      const { data: recentApplications } = await supabase
        .from("applications")
        .select("*")
        .gte("created_at", cutoffDate.toISOString());

      // Load call records
      const { data: calls } = await supabase
        .from("call_records")
        .select("*")
        .gte("created_at", cutoffDate.toISOString());

      // Calculate statistics
      const totalApplications = applications?.length || 0;
      const acceptedCount = applications?.filter(a => 
        a.status === "visa_approved" || a.status === "offer_received"
      ).length || 0;
      const rejectedCount = applications?.filter(a => a.status === "rejected").length || 0;
      const pendingCount = applications?.filter(a => 
        !["rejected", "visa_approved", "completed", "offer_received"].includes(a.status)
      ).length || 0;

      // Application by status
      const statusCounts: Record<string, number> = {};
      applications?.forEach(app => {
        statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
      });

      // Applications by university
      const universityCounts: Record<string, number> = {};
      applications?.forEach(app => {
        if (app.university) {
          universityCounts[app.university] = (universityCounts[app.university] || 0) + 1;
        }
      });

      // Call statistics
      const totalCallDuration = calls?.reduce((sum, call) => sum + (call.duration || 0), 0) || 0;
      const avgDuration = calls?.length ? Math.round(totalCallDuration / calls.length) : 0;

      setStats({
        totalStudents: allStudents?.length || 0,
        newStudents: newStudents?.length || 0,
        totalApplications,
        successRate: totalApplications > 0 ? Math.round((acceptedCount / totalApplications) * 100) : 0,
        pendingApplications: pendingCount,
        acceptedApplications: acceptedCount,
        rejectedApplications: rejectedCount,
        totalCalls: calls?.length || 0,
        avgCallDuration: avgDuration,
        applicationsByStatus: statusCounts,
        applicationsByUniversity: universityCounts
      });
    } catch (error) {
      console.error("Error loading analytics:", error);
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="365">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Students
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStudents}</div>
            <p className="text-xs text-muted-foreground mt-1">
              +{stats.newStudents} in selected period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.successRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.acceptedApplications} accepted
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pendingApplications}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Applications in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Total Calls
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCalls}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg: {stats.avgCallDuration}s
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Application Status Breakdown */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Applications by Status
            </CardTitle>
            <CardDescription>
              Distribution of application statuses
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats.applicationsByStatus).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <span className="text-sm capitalize">{status.replace(/_/g, " ")}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary"
                        style={{ 
                          width: `${((count as number) / stats.totalApplications) * 100}%` 
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold w-8">{count as number}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Top Universities
            </CardTitle>
            <CardDescription>
              Most applied universities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats.applicationsByUniversity)
                .sort((a: any, b: any) => (b[1] as number) - (a[1] as number))
                .slice(0, 5)
                .map(([university, count]) => (
                  <div key={university} className="flex items-center justify-between">
                    <span className="text-sm">{university}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-accent"
                          style={{ 
                            width: `${((count as number) / stats.totalApplications) * 100}%` 
                          }}
                        />
                      </div>
                      <span className="text-sm font-semibold w-8">{count as number}</span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Summary</CardTitle>
          <CardDescription>
            Overview of key performance indicators
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.acceptedApplications}</p>
                <p className="text-sm text-muted-foreground">Accepted Applications</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-yellow-100 dark:bg-yellow-900 flex items-center justify-center">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pendingApplications}</p>
                <p className="text-sm text-muted-foreground">In Progress</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.rejectedApplications}</p>
                <p className="text-sm text-muted-foreground">Rejected Applications</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
