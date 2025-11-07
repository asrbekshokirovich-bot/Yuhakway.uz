import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, CheckCircle2, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, startOfWeek, endOfWeek } from "date-fns";

interface Milestone {
  id: string;
  milestone_type: string;
  milestone_date: string;
  title: string;
  description: string | null;
  is_completed: boolean;
  application_id?: string;
  university_id?: string;
  is_university_milestone?: boolean;
}

interface ApplicationCalendarProps {
  userId: string;
}

export const ApplicationCalendar = ({ userId }: ApplicationCalendarProps) => {
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    loadMilestones();
  }, [userId]);

  const loadMilestones = async () => {
    try {
      const { data: applications } = await supabase
        .from("applications")
        .select("id, university_id")
        .eq("student_id", userId);

      if (!applications || applications.length === 0) {
        setLoading(false);
        return;
      }

      const applicationIds = applications.map((app) => app.id);
      const universityIds = [...new Set(applications.map((app) => app.university_id).filter(Boolean))];

      // Load application-specific milestones
      const { data: appMilestones, error: appError } = await supabase
        .from("application_milestones")
        .select("*")
        .in("application_id", applicationIds)
        .order("milestone_date", { ascending: true });

      if (appError) throw appError;

      // Load university-wide milestones for the student's universities
      const { data: univMilestones, error: univError } = await supabase
        .from("university_milestones")
        .select("*")
        .in("university_id", universityIds)
        .order("milestone_date", { ascending: true });

      if (univError) throw univError;

      // Combine milestones and mark university ones
      const combinedMilestones = [
        ...(appMilestones || []),
        ...(univMilestones || []).map(m => ({ ...m, is_university_milestone: true, is_completed: false }))
      ];

      setMilestones(combinedMilestones);
    } catch (error) {
      console.error("Error loading milestones:", error);
    } finally {
      setLoading(false);
    }
  };

  const getMilestonesForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return milestones.filter((m) => m.milestone_date === dateStr);
  };

  const getMilestoneTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      application_deadline: "bg-blue-500",
      document_submission: "bg-orange-500",
      tuition_payment: "bg-yellow-500",
      visa_application: "bg-purple-500",
      visa_interview: "bg-pink-500",
      enrollment_deadline: "bg-red-500",
      enrollment: "bg-red-500",
      orientation: "bg-green-500",
      semester_start: "bg-teal-500",
      other: "bg-gray-500",
    };
    return colors[type] || colors.other;
  };

  const getDaysInMonth = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    return eachDayOfInterval({ start: startDate, end: endDate });
  };

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date());
  };

  if (loading) {
    return (
      <Card className="glass-dark border-border/50">
        <CardContent className="py-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">{t('dashboard.calendar.loading')}</p>
        </CardContent>
      </Card>
    );
  }

  const days = getDaysInMonth();
  const today = new Date();

  return (
    <div className="space-y-6">
      <Card className="glass-dark border-border/50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              {format(currentMonth, "MMMM yyyy")}
            </CardTitle>
            <div className="flex gap-2">
              <button
                onClick={goToPreviousMonth}
                className="px-3 py-1 rounded-md hover:bg-secondary/50 transition-colors"
              >
                ←
              </button>
              <button
                onClick={goToToday}
                className="px-3 py-1 rounded-md hover:bg-secondary/50 transition-colors text-sm"
              >
                {t('calendar.today')}
              </button>
              <button
                onClick={goToNextMonth}
                className="px-3 py-1 rounded-md hover:bg-secondary/50 transition-colors"
              >
                →
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Weekday Headers */}
            {[t('calendar.weekdays.sun'), t('calendar.weekdays.mon'), t('calendar.weekdays.tue'), t('calendar.weekdays.wed'), t('calendar.weekdays.thu'), t('calendar.weekdays.fri'), t('calendar.weekdays.sat')].map((day) => (
              <div
                key={day}
                className="text-center text-sm font-semibold text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}

            {/* Calendar Days */}
            {days.map((day, dayIdx) => {
              const dayMilestones = getMilestonesForDate(day);
              const isToday = isSameDay(day, today);
              const isCurrentMonth = isSameMonth(day, currentMonth);

              return (
                <div
                  key={dayIdx}
                  className={cn(
                    "min-h-[120px] border border-border/30 rounded-lg p-2 transition-colors",
                    !isCurrentMonth && "bg-secondary/20 opacity-50",
                    isCurrentMonth && "bg-background hover:bg-secondary/10",
                    isToday && "ring-2 ring-primary ring-offset-2"
                  )}
                >
                  {/* Day Number */}
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={cn(
                        "text-sm font-medium",
                        isToday && "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center",
                        !isCurrentMonth && "text-muted-foreground"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                  </div>

                  {/* Milestones for this day */}
                  <div className="space-y-1">
                    {dayMilestones.slice(0, 3).map((milestone) => (
                      <div
                        key={milestone.id}
                        className={cn(
                          "text-xs p-1.5 rounded truncate flex items-center gap-1",
                          getMilestoneTypeColor(milestone.milestone_type),
                          "text-white cursor-pointer hover:opacity-80 transition-opacity",
                          milestone.is_university_milestone && "border-2 border-white/30"
                        )}
                        title={`${milestone.title}${milestone.is_university_milestone ? ' (University Milestone)' : ''}${milestone.description ? ` - ${milestone.description}` : ""}`}
                      >
                        {milestone.is_completed ? (
                          <CheckCircle2 className="h-3 w-3 flex-shrink-0" />
                        ) : (
                          <Clock className="h-3 w-3 flex-shrink-0" />
                        )}
                        <span className="truncate">{milestone.title}</span>
                      </div>
                    ))}
                    {dayMilestones.length > 3 && (
                      <div className="text-xs text-muted-foreground pl-1">
                        +{dayMilestones.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Milestones Summary */}
      <Card className="glass-dark border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">{t('dashboard.calendar.upcoming')}</CardTitle>
        </CardHeader>
        <CardContent>
          {milestones.filter((m) => {
            const milestoneDate = new Date(m.milestone_date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return milestoneDate >= today && !m.is_completed;
          }).length === 0 ? (
            <p className="text-center text-muted-foreground py-6">
              {t('dashboard.calendar.noUpcoming')}
            </p>
          ) : (
            <div className="space-y-3">
              {milestones
                .filter((m) => {
                  const milestoneDate = new Date(m.milestone_date);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return milestoneDate >= today && !m.is_completed;
                })
                .slice(0, 5)
                .map((milestone) => {
                  const daysUntil = Math.ceil(
                    (new Date(milestone.milestone_date).getTime() - new Date().getTime()) /
                      (1000 * 60 * 60 * 24)
                  );
                  return (
                    <div
                      key={milestone.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-secondary/20"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg bg-primary/10 border border-primary/20">
                          <span className="text-xs font-medium text-primary">
                            {format(new Date(milestone.milestone_date), 'MMM')}
                          </span>
                          <span className="text-lg font-bold text-primary">
                            {format(new Date(milestone.milestone_date), 'd')}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{milestone.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {daysUntil === 0
                              ? t('dashboard.calendar.today')
                              : daysUntil === 1
                              ? t('dashboard.calendar.tomorrow')
                              : `${daysUntil} ${t('dashboard.calendar.daysFromNow')}`}
                          </p>
                        </div>
                      </div>
                      <Badge className={getMilestoneTypeColor(milestone.milestone_type)}>
                        {milestone.milestone_type.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
