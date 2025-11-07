import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, CheckCircle2, Clock, Package, FileCheck, School } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, startOfWeek, endOfWeek } from "date-fns";
import { useTranslation } from 'react-i18next';

interface CalendarEvent {
  id: string;
  type: "task" | "delivery" | "milestone" | "application";
  date: string;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  student_name?: string;
}

interface StaffCalendarProps {
  userId: string;
}

export const StaffCalendar = ({ userId }: StaffCalendarProps) => {
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    loadEvents();
  }, [userId]);

  const loadEvents = async () => {
    try {
      const allEvents: CalendarEvent[] = [];

      // Load tasks/reminders
      const { data: tasks } = await supabase
        .from("reminders")
        .select(`
          *,
          student:profiles!reminders_student_id_fkey(full_name)
        `)
        .or(`assigned_to.eq.${userId},created_by.eq.${userId}`)
        .gte("due_date", format(new Date(), "yyyy-MM-dd"));

      if (tasks) {
        allEvents.push(
          ...tasks.map((task) => ({
            id: task.id,
            type: "task" as const,
            date: format(new Date(task.due_date), "yyyy-MM-dd"),
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            student_name: task.student?.full_name,
          }))
        );
      }

      // Load deliveries
      const { data: deliveries } = await supabase
        .from("document_deliveries")
        .select(`
          *,
          university:universities(name_en)
        `)
        .not("delivery_date", "is", null)
        .gte("delivery_date", format(new Date(), "yyyy-MM-dd"));

      if (deliveries) {
        allEvents.push(
          ...deliveries.map((delivery) => ({
            id: delivery.id,
            type: "delivery" as const,
            date: delivery.delivery_date,
            title: `Delivery to ${delivery.university?.name_en || "University"}`,
            status: delivery.status,
          }))
        );
      }

      // Load university milestones
      const { data: milestones } = await supabase
        .from("university_milestones")
        .select(`
          *,
          university:universities(name_en)
        `)
        .gte("milestone_date", format(new Date(), "yyyy-MM-dd"));

      if (milestones) {
        allEvents.push(
          ...milestones.map((milestone) => ({
            id: milestone.id,
            type: "milestone" as const,
            date: milestone.milestone_date,
            title: `${milestone.university?.name_en || "University"}: ${milestone.title}`,
            description: milestone.description,
          }))
        );
      }

      // Load application deadlines
      const { data: applications } = await supabase
        .from("application_milestones")
        .select(`
          *,
          application:applications(
            student:profiles!applications_student_id_fkey(full_name),
            university
          )
        `)
        .gte("milestone_date", format(new Date(), "yyyy-MM-dd"))
        .eq("is_completed", false);

      if (applications) {
        allEvents.push(
          ...applications.map((app) => ({
            id: app.id,
            type: "application" as const,
            date: app.milestone_date,
            title: app.title,
            description: app.description,
            student_name: app.application?.student?.full_name,
          }))
        );
      }

      setEvents(allEvents);
    } catch (error) {
      console.error("Error loading calendar events:", error);
    } finally {
      setLoading(false);
    }
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return events.filter((e) => e.date === dateStr);
  };

  const getEventTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      task: "bg-blue-500",
      delivery: "bg-purple-500",
      milestone: "bg-orange-500",
      application: "bg-green-500",
    };
    return colors[type] || "bg-gray-500";
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case "task":
        return <CheckCircle2 className="h-3 w-3 flex-shrink-0" />;
      case "delivery":
        return <Package className="h-3 w-3 flex-shrink-0" />;
      case "milestone":
        return <School className="h-3 w-3 flex-shrink-0" />;
      case "application":
        return <FileCheck className="h-3 w-3 flex-shrink-0" />;
      default:
        return <Clock className="h-3 w-3 flex-shrink-0" />;
    }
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
      <Card>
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
      <Card>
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
                {t('common.today')}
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
            {[
              t('dashboard.calendar.weekdays.sun'),
              t('dashboard.calendar.weekdays.mon'),
              t('dashboard.calendar.weekdays.tue'),
              t('dashboard.calendar.weekdays.wed'),
              t('dashboard.calendar.weekdays.thu'),
              t('dashboard.calendar.weekdays.fri'),
              t('dashboard.calendar.weekdays.sat')
            ].map((day) => (
              <div
                key={day}
                className="text-center text-sm font-semibold text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}

            {/* Calendar Days */}
            {days.map((day, dayIdx) => {
              const dayEvents = getEventsForDate(day);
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

                  {/* Events for this day */}
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        className={cn(
                          "text-xs p-1.5 rounded truncate flex items-center gap-1",
                          getEventTypeColor(event.type),
                          "text-white cursor-pointer hover:opacity-80 transition-opacity"
                        )}
                        title={`${event.title}${event.student_name ? ` - ${event.student_name}` : ""}${event.description ? ` - ${event.description}` : ""}`}
                      >
                        {getEventIcon(event.type)}
                        <span className="truncate">{event.title}</span>
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-muted-foreground pl-1">
                        +{dayEvents.length - 3} {t('common.more')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Events Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('dashboard.calendar.upcoming')}</CardTitle>
        </CardHeader>
        <CardContent>
          {events.filter((e) => {
            const eventDate = new Date(e.date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return eventDate >= today;
          }).length === 0 ? (
            <p className="text-center text-muted-foreground py-6">
              {t('dashboard.calendar.noUpcoming')}
            </p>
          ) : (
            <div className="space-y-3">
              {events
                .filter((e) => {
                  const eventDate = new Date(e.date);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return eventDate >= today;
                })
                .slice(0, 5)
                .map((event) => {
                  const daysUntil = Math.ceil(
                    (new Date(event.date).getTime() - new Date().getTime()) /
                      (1000 * 60 * 60 * 24)
                  );
                  return (
                    <div
                      key={event.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-secondary/20"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg bg-primary/10 border border-primary/20">
                          <span className="text-xs font-medium text-primary">
                            {format(new Date(event.date), 'MMM')}
                          </span>
                          <span className="text-lg font-bold text-primary">
                            {format(new Date(event.date), 'd')}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{event.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {event.student_name && `${event.student_name} • `}
                            {daysUntil === 0
                              ? t('common.today')
                              : daysUntil === 1
                              ? t('common.tomorrow')
                              : `${daysUntil} ${t('dashboard.calendar.daysFromNow')}`}
                          </p>
                        </div>
                      </div>
                      <Badge className={getEventTypeColor(event.type)}>
                        {event.type}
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
