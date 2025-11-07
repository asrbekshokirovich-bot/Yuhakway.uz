import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AddProgramModalProps {
  universityId: string;
  universityName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddProgramModal = ({
  universityId,
  universityName,
  open,
  onOpenChange,
  onSuccess,
}: AddProgramModalProps) => {
  const [programNameEn, setProgramNameEn] = useState("");
  const [programNameKo, setProgramNameKo] = useState("");
  const [programNameRu, setProgramNameRu] = useState("");
  const [programNameUz, setProgramNameUz] = useState("");
  const [faculty, setFaculty] = useState("");
  const [tuitionFee, setTuitionFee] = useState("");
  const [durationYears, setDurationYears] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionKo, setDescriptionKo] = useState("");
  const [descriptionRu, setDescriptionRu] = useState("");
  const [descriptionUz, setDescriptionUz] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!programNameEn || !faculty || !tuitionFee) {
      toast({
        title: "Missing fields",
        description: "Program name (English), faculty, and tuition fee are required",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("university_programs").insert({
        university_id: universityId,
        program_name_en: programNameEn.trim(),
        program_name_ko: programNameKo.trim() || null,
        program_name_ru: programNameRu.trim() || null,
        program_name_uz: programNameUz.trim() || null,
        faculty: faculty.trim(),
        tuition_fee: parseFloat(tuitionFee),
        duration_years: durationYears ? parseInt(durationYears) : null,
        description_en: descriptionEn.trim() || null,
        description_ko: descriptionKo.trim() || null,
        description_ru: descriptionRu.trim() || null,
        description_uz: descriptionUz.trim() || null,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Program added successfully",
      });

      resetForm();
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setProgramNameEn("");
    setProgramNameKo("");
    setProgramNameRu("");
    setProgramNameUz("");
    setFaculty("");
    setTuitionFee("");
    setDurationYears("");
    setDescriptionEn("");
    setDescriptionKo("");
    setDescriptionRu("");
    setDescriptionUz("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Program to {universityName}</DialogTitle>
          <DialogDescription>
            Add a faculty/program with specific tuition fee
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="names">Names</TabsTrigger>
              <TabsTrigger value="descriptions">Descriptions</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="program-name-en">Program Name (English) *</Label>
                <Input
                  id="program-name-en"
                  value={programNameEn}
                  onChange={(e) => setProgramNameEn(e.target.value)}
                  placeholder="e.g., Computer Science"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="faculty">Faculty *</Label>
                  <Input
                    id="faculty"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    placeholder="e.g., Engineering"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tuition">Tuition Fee (USD) *</Label>
                  <Input
                    id="tuition"
                    type="number"
                    value={tuitionFee}
                    onChange={(e) => setTuitionFee(e.target.value)}
                    placeholder="e.g., 8000"
                    required
                    min="0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Duration (Years)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={durationYears}
                  onChange={(e) => setDurationYears(e.target.value)}
                  placeholder="e.g., 4"
                  min="1"
                  max="10"
                />
              </div>
            </TabsContent>

            <TabsContent value="names" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name-ko">Program Name (Korean)</Label>
                <Input
                  id="name-ko"
                  value={programNameKo}
                  onChange={(e) => setProgramNameKo(e.target.value)}
                  placeholder="컴퓨터 과학"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-ru">Program Name (Russian)</Label>
                <Input
                  id="name-ru"
                  value={programNameRu}
                  onChange={(e) => setProgramNameRu(e.target.value)}
                  placeholder="Информатика"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-uz">Program Name (Uzbek)</Label>
                <Input
                  id="name-uz"
                  value={programNameUz}
                  onChange={(e) => setProgramNameUz(e.target.value)}
                  placeholder="Kompyuter fanlari"
                />
              </div>
            </TabsContent>

            <TabsContent value="descriptions" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="desc-en">Description (English)</Label>
                <Textarea
                  id="desc-en"
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  placeholder="Program description..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-ko">Description (Korean)</Label>
                <Textarea
                  id="desc-ko"
                  value={descriptionKo}
                  onChange={(e) => setDescriptionKo(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-ru">Description (Russian)</Label>
                <Textarea
                  id="desc-ru"
                  value={descriptionRu}
                  onChange={(e) => setDescriptionRu(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-uz">Description (Uzbek)</Label>
                <Textarea
                  id="desc-uz"
                  value={descriptionUz}
                  onChange={(e) => setDescriptionUz(e.target.value)}
                  rows={3}
                />
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Adding..." : "Add Program"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
