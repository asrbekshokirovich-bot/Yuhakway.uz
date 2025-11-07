import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  FileText, 
  CheckCircle2,
  Phone,
  TrendingUp,
  Activity
} from "lucide-react";
import { useTranslation } from 'react-i18next';

interface OverviewDashboardProps {
  studentsCount: number;
  applicationsCount: number;
  tasksCount: number;
  callsCount: number;
  onNavigateToStudents?: () => void;
  onNavigateToApplications?: () => void;
  onNavigateToTasks?: () => void;
  onNavigateToCalls?: () => void;
  onAddStudent?: () => void;
  onAddApplication?: () => void;
  onAddTask?: () => void;
  onLogCall?: () => void;
}

export const OverviewDashboard = ({
  studentsCount,
  applicationsCount,
  tasksCount,
  callsCount,
  onNavigateToStudents,
  onNavigateToApplications,
  onNavigateToTasks,
  onNavigateToCalls,
  onAddStudent,
  onAddApplication,
  onAddTask,
  onLogCall,
}: OverviewDashboardProps) => {
  const { t } = useTranslation();
  
  const stats = [
    {
      title: t('crm.totalStudents'),
      value: studentsCount,
      icon: Users,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: t('crm.activeApplications'),
      value: applicationsCount,
      icon: FileText,
      color: "text-accent",
      bgColor: "bg-accent/10",
    },
    {
      title: t('crm.pendingTasks'),
      value: tasksCount,
      icon: CheckCircle2,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
    {
      title: t('crm.callsToday'),
      value: callsCount,
      icon: Phone,
      color: "text-success",
      bgColor: "bg-success/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-3xl font-bold text-foreground">{t('dashboard.overviewTitle')}</h2>
        <p className="text-muted-foreground mt-1">{t('dashboard.overviewSubtitle')}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          const handleClick = () => {
            if (stat.title === t('crm.totalStudents') && onNavigateToStudents) onNavigateToStudents();
            if (stat.title === t('crm.activeApplications') && onNavigateToApplications) onNavigateToApplications();
            if (stat.title === t('crm.pendingTasks') && onNavigateToTasks) onNavigateToTasks();
            if (stat.title === t('crm.callsToday') && onNavigateToCalls) onNavigateToCalls();
          };
          
          return (
            <Card 
              key={index} 
              className="card-hover border-border/50 cursor-pointer transition-all hover:scale-105"
              onClick={handleClick}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-2">{t('dashboard.currentTotal')}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Info Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              {t('dashboard.gettingStarted')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3 py-2">
                <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{t('dashboard.actions.addStudent')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.actionsDesc.addStudent')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2">
                <div className="h-2 w-2 rounded-full bg-accent mt-2" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{t('dashboard.actions.createApplication')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.actionsDesc.createApplication')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2">
                <div className="h-2 w-2 rounded-full bg-warning mt-2" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{t('dashboard.actions.createTask')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.actionsDesc.createTask')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2">
                <div className="h-2 w-2 rounded-full bg-success mt-2" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{t('dashboard.actions.logCall')}</p>
                  <p className="text-xs text-muted-foreground">{t('dashboard.actionsDesc.logCall')}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              {t('dashboard.quickActions')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <button 
                onClick={onAddStudent}
                className="w-full text-left p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
              >
                <p className="text-sm font-medium">{t('dashboard.quickAction.addStudent')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard.quickActionDesc.addStudent')}</p>
              </button>
              <button 
                onClick={onAddApplication}
                className="w-full text-left p-3 rounded-lg bg-accent/10 hover:bg-accent/20 transition-colors"
              >
                <p className="text-sm font-medium">{t('dashboard.quickAction.newApp')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard.quickActionDesc.newApp')}</p>
              </button>
              <button 
                onClick={onAddTask}
                className="w-full text-left p-3 rounded-lg bg-warning/10 hover:bg-warning/20 transition-colors"
              >
                <p className="text-sm font-medium">{t('dashboard.quickAction.createTask')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard.quickActionDesc.createTask')}</p>
              </button>
              <button 
                onClick={onLogCall}
                className="w-full text-left p-3 rounded-lg bg-success/10 hover:bg-success/20 transition-colors"
              >
                <p className="text-sm font-medium">{t('dashboard.quickAction.logCall')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard.quickActionDesc.logCall')}</p>
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};