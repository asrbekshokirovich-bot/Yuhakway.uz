import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { School, Calendar, DollarSign, Users, Plus, Edit, UserPlus } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AddUniversityMilestoneModal } from "./AddUniversityMilestoneModal";
import { AddProgramModal } from "./AddProgramModal";
import { AddScholarshipModal } from "./AddScholarshipModal";

interface UniversityCardProps {
  university: {
    id: string;
    name_en: string;
    city?: string;
    tuition_min?: number;
    tuition_max?: number;
    ranking?: number;
    application_start_date?: string;
    application_end_date?: string;
    logo_url?: string;
  };
  studentCount: number;
  milestoneCount: number;
  students: Array<{ id: string; full_name: string }>;
  onRefresh: () => void;
  onViewStudents?: (universityId: string, universityName: string) => void;
}

export const UniversityCard = ({ university, studentCount, milestoneCount, students, onRefresh, onViewStudents }: UniversityCardProps) => {
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [showScholarshipModal, setShowScholarshipModal] = useState(false);
  const { toast } = useToast();

  const handleAssignStudent = async (studentId: string) => {
    try {
      const { error } = await supabase.from("applications").insert({
        student_id: studentId,
        university_id: university.id,
        status: "inquiry",
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Student assigned to university",
      });

      onRefresh();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Card 
        className="glass-dark border-border/50 hover:shadow-glow transition-all duration-300 smooth-hover cursor-pointer"
        onClick={() => onViewStudents?.(university.id, university.name_en)}
      >
        <CardHeader className="border-b border-border/30">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              {university.logo_url ? (
                <img 
                  src={university.logo_url} 
                  alt={university.name_en}
                  className="w-16 h-16 rounded-lg object-cover border border-border/50"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                  <School className="h-8 w-8 text-primary" />
                </div>
              )}
              <div>
                <CardTitle className="text-xl flex items-center gap-2">
                  {university.name_en}
                  {university.ranking && (
                    <Badge variant="secondary" className="ml-2">
                      Rank #{university.ranking}
                    </Badge>
                  )}
                </CardTitle>
                {university.city && (
                  <p className="text-sm text-muted-foreground mt-1">{university.city}</p>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <div className="space-y-4">
            {/* Statistics */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 rounded-lg bg-secondary/30 border border-border/30">
                <Users className="h-5 w-5 text-primary mx-auto mb-1" />
                <p className="text-2xl font-bold">{studentCount}</p>
                <p className="text-xs text-muted-foreground">Students</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-secondary/30 border border-border/30">
                <Calendar className="h-5 w-5 text-primary mx-auto mb-1" />
                <p className="text-2xl font-bold">{milestoneCount}</p>
                <p className="text-xs text-muted-foreground">Milestones</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-secondary/30 border border-border/30">
                <DollarSign className="h-5 w-5 text-primary mx-auto mb-1" />
                <p className="text-sm font-bold">
                  {university.tuition_min && university.tuition_max
                    ? `$${university.tuition_min.toLocaleString()}-${university.tuition_max.toLocaleString()}`
                    : "N/A"}
                </p>
                <p className="text-xs text-muted-foreground">Tuition</p>
              </div>
            </div>

            {/* Application Period */}
            {university.application_start_date && university.application_end_date && (
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">Application Period</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(university.application_start_date), "MMM dd, yyyy")} -{" "}
                  {format(new Date(university.application_end_date), "MMM dd, yyyy")}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2 pt-2">
              {/* Student Assignment */}
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-border/30">
                <UserPlus className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <Select onValueChange={handleAssignStudent}>
                  <SelectTrigger className="flex-1 bg-background border-border hover:border-primary transition-colors z-50">
                    <SelectValue placeholder="Assign student..." />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border z-[100]">
                    {students.map((student) => (
                      <SelectItem 
                        key={student.id} 
                        value={student.id}
                        className="cursor-pointer hover:bg-accent"
                      >
                        {student.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowMilestoneModal(true)}
                  className="flex-1"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Milestone
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {/* TODO: Navigate to university detail view */}}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProgramModal(true)}
                  className="flex-1"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Program
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowScholarshipModal(true)}
                  className="flex-1"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Scholarship
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <AddUniversityMilestoneModal
        universityId={university.id}
        universityName={university.name_en}
        open={showMilestoneModal}
        onOpenChange={setShowMilestoneModal}
        onSuccess={() => {
          onRefresh();
          setShowMilestoneModal(false);
        }}
      />

      <AddProgramModal
        universityId={university.id}
        universityName={university.name_en}
        open={showProgramModal}
        onOpenChange={setShowProgramModal}
        onSuccess={() => {
          onRefresh();
          setShowProgramModal(false);
        }}
      />

      <AddScholarshipModal
        universityId={university.id}
        universityName={university.name_en}
        open={showScholarshipModal}
        onOpenChange={setShowScholarshipModal}
        onSuccess={() => {
          onRefresh();
          setShowScholarshipModal(false);
        }}
      />
    </>
  );
};