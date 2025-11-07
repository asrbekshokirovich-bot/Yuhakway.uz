import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AddScholarshipModalProps {
  universityId: string;
  universityName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddScholarshipModal = ({
  universityId,
  universityName,
  open,
  onOpenChange,
  onSuccess,
}: AddScholarshipModalProps) => {
  const [scholarshipNameEn, setScholarshipNameEn] = useState("");
  const [scholarshipNameKo, setScholarshipNameKo] = useState("");
  const [scholarshipNameRu, setScholarshipNameRu] = useState("");
  const [scholarshipNameUz, setScholarshipNameUz] = useState("");
  const [testType, setTestType] = useState<"ielts" | "topik" | "both">("ielts");
  const [minIeltsScore, setMinIeltsScore] = useState("");
  const [minTopikScore, setMinTopikScore] = useState("");
  const [scholarshipPercentage, setScholarshipPercentage] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionKo, setDescriptionKo] = useState("");
  const [descriptionRu, setDescriptionRu] = useState("");
  const [descriptionUz, setDescriptionUz] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!scholarshipNameEn || !scholarshipPercentage) {
      toast({
        title: "Missing fields",
        description: "Scholarship name and percentage are required",
        variant: "destructive",
      });
      return;
    }

    if ((testType === "ielts" || testType === "both") && !minIeltsScore) {
      toast({
        title: "Missing IELTS score",
        description: "Please provide minimum IELTS score",
        variant: "destructive",
      });
      return;
    }

    if ((testType === "topik" || testType === "both") && !minTopikScore) {
      toast({
        title: "Missing TOPIK score",
        description: "Please provide minimum TOPIK score",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("university_scholarships").insert({
        university_id: universityId,
        scholarship_name_en: scholarshipNameEn.trim(),
        scholarship_name_ko: scholarshipNameKo.trim() || null,
        scholarship_name_ru: scholarshipNameRu.trim() || null,
        scholarship_name_uz: scholarshipNameUz.trim() || null,
        test_type: testType,
        min_ielts_score: minIeltsScore ? parseFloat(minIeltsScore) : null,
        min_topik_score: minTopikScore ? parseInt(minTopikScore) : null,
        scholarship_percentage: parseInt(scholarshipPercentage),
        description_en: descriptionEn.trim() || null,
        description_ko: descriptionKo.trim() || null,
        description_ru: descriptionRu.trim() || null,
        description_uz: descriptionUz.trim() || null,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Scholarship added successfully",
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
    setScholarshipNameEn("");
    setScholarshipNameKo("");
    setScholarshipNameRu("");
    setScholarshipNameUz("");
    setTestType("ielts");
    setMinIeltsScore("");
    setMinTopikScore("");
    setScholarshipPercentage("");
    setDescriptionEn("");
    setDescriptionKo("");
    setDescriptionRu("");
    setDescriptionUz("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Scholarship to {universityName}</DialogTitle>
          <DialogDescription>
            Add a scholarship based on IELTS or TOPIK scores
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
                <Label htmlFor="scholarship-name-en">Scholarship Name (English) *</Label>
                <Input
                  id="scholarship-name-en"
                  value={scholarshipNameEn}
                  onChange={(e) => setScholarshipNameEn(e.target.value)}
                  placeholder="e.g., Academic Excellence Scholarship"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="test-type">Test Type *</Label>
                <Select value={testType} onValueChange={(value: "ielts" | "topik" | "both") => setTestType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ielts">IELTS</SelectItem>
                    <SelectItem value="topik">TOPIK</SelectItem>
                    <SelectItem value="both">Both IELTS & TOPIK</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {(testType === "ielts" || testType === "both") && (
                  <div className="space-y-2">
                    <Label htmlFor="ielts-score">Min IELTS Score *</Label>
                    <Input
                      id="ielts-score"
                      type="number"
                      step="0.5"
                      value={minIeltsScore}
                      onChange={(e) => setMinIeltsScore(e.target.value)}
                      placeholder="e.g., 6.5"
                      required={testType === "ielts" || testType === "both"}
                      min="0"
                      max="9"
                    />
                  </div>
                )}

                {(testType === "topik" || testType === "both") && (
                  <div className="space-y-2">
                    <Label htmlFor="topik-score">Min TOPIK Level *</Label>
                    <Input
                      id="topik-score"
                      type="number"
                      value={minTopikScore}
                      onChange={(e) => setMinTopikScore(e.target.value)}
                      placeholder="e.g., 4"
                      required={testType === "topik" || testType === "both"}
                      min="1"
                      max="6"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="percentage">Scholarship Percentage (%) *</Label>
                <Input
                  id="percentage"
                  type="number"
                  value={scholarshipPercentage}
                  onChange={(e) => setScholarshipPercentage(e.target.value)}
                  placeholder="e.g., 50"
                  required
                  min="1"
                  max="100"
                />
                <p className="text-sm text-muted-foreground">
                  Percentage of tuition fee covered by this scholarship
                </p>
              </div>
            </TabsContent>

            <TabsContent value="names" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name-ko">Scholarship Name (Korean)</Label>
                <Input
                  id="name-ko"
                  value={scholarshipNameKo}
                  onChange={(e) => setScholarshipNameKo(e.target.value)}
                  placeholder="학업 우수 장학금"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-ru">Scholarship Name (Russian)</Label>
                <Input
                  id="name-ru"
                  value={scholarshipNameRu}
                  onChange={(e) => setScholarshipNameRu(e.target.value)}
                  placeholder="Стипендия за академические успехи"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-uz">Scholarship Name (Uzbek)</Label>
                <Input
                  id="name-uz"
                  value={scholarshipNameUz}
                  onChange={(e) => setScholarshipNameUz(e.target.value)}
                  placeholder="Akademik muvaffaqiyat uchun stipendiya"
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
                  placeholder="Scholarship description..."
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
              {loading ? "Adding..." : "Add Scholarship"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
