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

interface AddUniversityModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddUniversityModal = ({
  open,
  onOpenChange,
  onSuccess,
}: AddUniversityModalProps) => {
  const [nameEn, setNameEn] = useState("");
  const [nameKo, setNameKo] = useState("");
  const [nameRu, setNameRu] = useState("");
  const [nameUz, setNameUz] = useState("");
  const [city, setCity] = useState("");
  const [tuitionMin, setTuitionMin] = useState("");
  const [tuitionMax, setTuitionMax] = useState("");
  const [applicationStartDate, setApplicationStartDate] = useState("");
  const [applicationEndDate, setApplicationEndDate] = useState("");
  const [onlineAppStartDate, setOnlineAppStartDate] = useState("");
  const [onlineAppEndDate, setOnlineAppEndDate] = useState("");
  const [offlineAppStartDate, setOfflineAppStartDate] = useState("");
  const [offlineAppEndDate, setOfflineAppEndDate] = useState("");
  const [interviewDate, setInterviewDate] = useState("");
  const [resultsAnnouncementDate, setResultsAnnouncementDate] = useState("");
  const [tuitionPaymentDeadline, setTuitionPaymentDeadline] = useState("");
  const [admissionLetterDate, setAdmissionLetterDate] = useState("");
  const [applicationFormPdfUrl, setApplicationFormPdfUrl] = useState("");
  const [applicationFormFile, setApplicationFormFile] = useState<File | null>(null);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [ranking, setRanking] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionKo, setDescriptionKo] = useState("");
  const [descriptionRu, setDescriptionRu] = useState("");
  const [descriptionUz, setDescriptionUz] = useState("");
  const [admissionTestType, setAdmissionTestType] = useState<"ielts" | "topik" | "both" | "none">("none");
  const [minIeltsScore, setMinIeltsScore] = useState("");
  const [minTopikScore, setMinTopikScore] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nameEn || !city) {
      toast({
        title: "Missing fields",
        description: "University name (English) and city are required",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      let pdfUrl = applicationFormPdfUrl;

      // Upload application form PDF if file is selected
      if (applicationFormFile) {
        const fileExt = applicationFormFile.name.split('.').pop();
        const fileName = `universities/${nameEn.replace(/[^a-z0-9]/gi, '_').toLowerCase()}-application-form.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('student-documents')
          .upload(fileName, applicationFormFile, {
            cacheControl: '3600',
            upsert: true
          });

        if (uploadError) {
          console.error("Upload error:", uploadError);
          toast({
            title: "Upload failed",
            description: "Failed to upload application form PDF",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('student-documents')
          .getPublicUrl(fileName);
        
        pdfUrl = publicUrl;
      }

      const { error } = await supabase.from("universities").insert({
        name_en: nameEn.trim(),
        name_ko: nameKo.trim() || null,
        name_ru: nameRu.trim() || null,
        name_uz: nameUz.trim() || null,
        city: city.trim(),
        tuition_min: tuitionMin ? parseFloat(tuitionMin) : null,
        tuition_max: tuitionMax ? parseFloat(tuitionMax) : null,
        application_start_date: applicationStartDate || null,
        application_end_date: applicationEndDate || null,
        online_application_start_date: onlineAppStartDate || null,
        online_application_end_date: onlineAppEndDate || null,
        offline_application_start_date: offlineAppStartDate || null,
        offline_application_end_date: offlineAppEndDate || null,
        interview_date: interviewDate || null,
        results_announcement_date: resultsAnnouncementDate || null,
        tuition_payment_deadline: tuitionPaymentDeadline || null,
        admission_letter_date: admissionLetterDate || null,
        application_form_pdf_url: pdfUrl || null,
        website_url: websiteUrl.trim() || null,
        logo_url: logoUrl.trim() || null,
        ranking: ranking ? parseInt(ranking) : null,
        description_en: descriptionEn.trim() || null,
        description_ko: descriptionKo.trim() || null,
        description_ru: descriptionRu.trim() || null,
        description_uz: descriptionUz.trim() || null,
        admission_test_type: admissionTestType !== "none" ? admissionTestType : null,
        min_ielts_score: minIeltsScore ? parseFloat(minIeltsScore) : null,
        min_topik_score: minTopikScore ? parseInt(minTopikScore) : null,
        is_active: true,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "University added successfully",
      });

      // Reset form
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
    setNameEn("");
    setNameKo("");
    setNameRu("");
    setNameUz("");
    setCity("");
    setTuitionMin("");
    setTuitionMax("");
    setApplicationStartDate("");
    setApplicationEndDate("");
    setOnlineAppStartDate("");
    setOnlineAppEndDate("");
    setOfflineAppStartDate("");
    setOfflineAppEndDate("");
    setInterviewDate("");
    setResultsAnnouncementDate("");
    setTuitionPaymentDeadline("");
    setAdmissionLetterDate("");
    setApplicationFormPdfUrl("");
    setApplicationFormFile(null);
    setWebsiteUrl("");
    setLogoUrl("");
    setRanking("");
    setDescriptionEn("");
    setDescriptionKo("");
    setDescriptionRu("");
    setDescriptionUz("");
    setAdmissionTestType("none");
    setMinIeltsScore("");
    setMinTopikScore("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New University</DialogTitle>
          <DialogDescription>
            Create a new university card with details and deadlines
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="dates">Application Dates</TabsTrigger>
              <TabsTrigger value="names">Names</TabsTrigger>
              <TabsTrigger value="descriptions">Descriptions</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name-en">University Name (English) *</Label>
                  <Input
                    id="name-en"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="e.g., Seoul National University"
                    required
                    maxLength={200}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Seoul"
                    required
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tuition-min">Minimum Tuition (USD)</Label>
                  <Input
                    id="tuition-min"
                    type="number"
                    value={tuitionMin}
                    onChange={(e) => setTuitionMin(e.target.value)}
                    placeholder="e.g., 5000"
                    min="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tuition-max">Maximum Tuition (USD)</Label>
                  <Input
                    id="tuition-max"
                    type="number"
                    value={tuitionMax}
                    onChange={(e) => setTuitionMax(e.target.value)}
                    placeholder="e.g., 15000"
                    min="0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="app-form-pdf">Application Form PDF</Label>
                <Input
                  id="app-form-pdf"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setApplicationFormFile(e.target.files?.[0] || null)}
                />
                {applicationFormFile && (
                  <p className="text-xs text-muted-foreground">
                    Selected: {applicationFormFile.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="website">Website URL</Label>
                  <Input
                    id="website"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://university.edu"
                    maxLength={500}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ranking">World Ranking</Label>
                  <Input
                    id="ranking"
                    type="number"
                    value={ranking}
                    onChange={(e) => setRanking(e.target.value)}
                    placeholder="e.g., 50"
                    min="1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="logo">Logo URL</Label>
                <Input
                  id="logo"
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  maxLength={500}
                />
              </div>

              <div className="space-y-4 p-4 bg-muted/50 rounded-lg mt-4">
                <h3 className="font-semibold">Admission Requirements</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="test-type">Required Test</Label>
                  <Select value={admissionTestType} onValueChange={(value: "ielts" | "topik" | "both" | "none") => setAdmissionTestType(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Test Required</SelectItem>
                      <SelectItem value="ielts">IELTS</SelectItem>
                      <SelectItem value="topik">TOPIK</SelectItem>
                      <SelectItem value="both">Both IELTS & TOPIK</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(admissionTestType === "ielts" || admissionTestType === "both") && (
                  <div className="space-y-2">
                    <Label htmlFor="min-ielts">Minimum IELTS Score</Label>
                    <Input
                      id="min-ielts"
                      type="number"
                      step="0.5"
                      value={minIeltsScore}
                      onChange={(e) => setMinIeltsScore(e.target.value)}
                      placeholder="e.g., 5.5"
                      min="0"
                      max="9"
                    />
                  </div>
                )}

                {(admissionTestType === "topik" || admissionTestType === "both") && (
                  <div className="space-y-2">
                    <Label htmlFor="min-topik">Minimum TOPIK Level</Label>
                    <Input
                      id="min-topik"
                      type="number"
                      value={minTopikScore}
                      onChange={(e) => setMinTopikScore(e.target.value)}
                      placeholder="e.g., 3"
                      min="1"
                      max="6"
                    />
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="dates" className="space-y-4">
              <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                <h3 className="font-semibold">Korean Application Process Dates</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="online-start">1. Online Application Start</Label>
                    <Input
                      id="online-start"
                      type="date"
                      value={onlineAppStartDate}
                      onChange={(e) => setOnlineAppStartDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="online-end">Online Application End</Label>
                    <Input
                      id="online-end"
                      type="date"
                      value={onlineAppEndDate}
                      onChange={(e) => setOnlineAppEndDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="offline-start">2. Offline Application Start</Label>
                    <Input
                      id="offline-start"
                      type="date"
                      value={offlineAppStartDate}
                      onChange={(e) => setOfflineAppStartDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="offline-end">Offline Application End</Label>
                    <Input
                      id="offline-end"
                      type="date"
                      value={offlineAppEndDate}
                      onChange={(e) => setOfflineAppEndDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="interview">3. Interview Date</Label>
                    <Input
                      id="interview"
                      type="date"
                      value={interviewDate}
                      onChange={(e) => setInterviewDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="results">4. Results Announcement</Label>
                    <Input
                      id="results"
                      type="date"
                      value={resultsAnnouncementDate}
                      onChange={(e) => setResultsAnnouncementDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tuition-deadline">5. Tuition Payment Deadline</Label>
                    <Input
                      id="tuition-deadline"
                      type="date"
                      value={tuitionPaymentDeadline}
                      onChange={(e) => setTuitionPaymentDeadline(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="admission-letter">6. Admission Letter Date</Label>
                    <Input
                      id="admission-letter"
                      type="date"
                      value={admissionLetterDate}
                      onChange={(e) => setAdmissionLetterDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-muted-foreground">General Application Period (Optional)</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="app-start">Start Date</Label>
                    <Input
                      id="app-start"
                      type="date"
                      value={applicationStartDate}
                      onChange={(e) => setApplicationStartDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="app-end">End Date</Label>
                    <Input
                      id="app-end"
                      type="date"
                      value={applicationEndDate}
                      onChange={(e) => setApplicationEndDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="names" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name-ko">University Name (Korean)</Label>
                <Input
                  id="name-ko"
                  value={nameKo}
                  onChange={(e) => setNameKo(e.target.value)}
                  placeholder="서울대학교"
                  maxLength={200}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-ru">University Name (Russian)</Label>
                <Input
                  id="name-ru"
                  value={nameRu}
                  onChange={(e) => setNameRu(e.target.value)}
                  placeholder="Сеульский национальный университет"
                  maxLength={200}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name-uz">University Name (Uzbek)</Label>
                <Input
                  id="name-uz"
                  value={nameUz}
                  onChange={(e) => setNameUz(e.target.value)}
                  placeholder="Seul Milliy Universiteti"
                  maxLength={200}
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
                  placeholder="Brief description of the university..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-ko">Description (Korean)</Label>
                <Textarea
                  id="desc-ko"
                  value={descriptionKo}
                  onChange={(e) => setDescriptionKo(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-ru">Description (Russian)</Label>
                <Textarea
                  id="desc-ru"
                  value={descriptionRu}
                  onChange={(e) => setDescriptionRu(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc-uz">Description (Uzbek)</Label>
                <Textarea
                  id="desc-uz"
                  value={descriptionUz}
                  onChange={(e) => setDescriptionUz(e.target.value)}
                  rows={4}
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
              {loading ? "Adding..." : "Add University"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};