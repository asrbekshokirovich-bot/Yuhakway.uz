import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface CreateDeliveryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const DOCUMENT_TYPES = [
  "Apostil of Diploma",
  "Apostil of Attestat",
  "Translation of Birth Certificate",
  "Photos",
  "Language Certificate",
  "Passport Copy",
  "International Passport Copy",
  "Application Form",
  "Recommendation Letter",
  "Bank Statement"
];

export function CreateDeliveryModal({ open, onOpenChange, onSuccess }: CreateDeliveryModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [universities, setUniversities] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    university_id: "",
    delivery_date: "",
    notes: ""
  });
  const [selectedDocTypes, setSelectedDocTypes] = useState<string[]>([]);
  const [picturesCount, setPicturesCount] = useState<number>(4);
  const [customDocuments, setCustomDocuments] = useState<string[]>([]);
  const [newCustomDoc, setNewCustomDoc] = useState("");

  useEffect(() => {
    if (open) {
      fetchUniversities();
      fetchStudents();
    }
  }, [open]);

  const fetchUniversities = async () => {
    const { data, error } = await supabase
      .from("universities")
      .select("id, name_en")
      .eq("is_active", true)
      .order("name_en");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load universities",
        variant: "destructive"
      });
    } else {
      setUniversities(data || []);
    }
  };

  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "student")
      .order("full_name");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load students",
        variant: "destructive"
      });
    } else {
      setStudents(data || []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.university_id) {
      toast({
        title: "Error",
        description: "Please select a university",
        variant: "destructive"
      });
      return;
    }

    if (selectedDocTypes.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one document type",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Create delivery
      const { data: delivery, error: deliveryError } = await supabase
        .from("document_deliveries")
        .insert({
          university_id: formData.university_id,
          created_by: user.id,
          delivery_date: formData.delivery_date || null,
          notes: formData.notes || null,
          status: "pending"
        })
        .select()
        .single();

      if (deliveryError) throw deliveryError;

      // Create delivery items for each student and document type (3 copies per student)
      const deliveryItems = [];
      for (const student of students) {
        // Process selected document types
        for (const docType of selectedDocTypes) {
          if (docType === "Photos") {
            // For photos, create the custom count specified
            for (let i = 0; i < picturesCount * 3; i++) {
              deliveryItems.push({
                delivery_id: delivery.id,
                student_id: student.id,
                document_type: `Photos (${picturesCount} photos)`,
                status: "pending"
              });
            }
          } else {
            // Create 3 copies for universities
            for (let i = 0; i < 3; i++) {
              deliveryItems.push({
                delivery_id: delivery.id,
                student_id: student.id,
                document_type: docType,
                status: "pending"
              });
            }
          }
        }
        
        // Process custom documents
        for (const customDoc of customDocuments) {
          // Create 3 copies for universities
          for (let i = 0; i < 3; i++) {
            deliveryItems.push({
              delivery_id: delivery.id,
              student_id: student.id,
              document_type: customDoc,
              status: "pending"
            });
          }
        }
      }

      const { error: itemsError } = await supabase
        .from("delivery_items")
        .insert(deliveryItems);

      if (itemsError) throw itemsError;

      toast({
        title: "Success",
        description: `Delivery created with ${deliveryItems.length} document items`
      });

      resetForm();
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ university_id: "", delivery_date: "", notes: "" });
    setSelectedDocTypes([]);
    setPicturesCount(4);
    setCustomDocuments([]);
    setNewCustomDoc("");
  };

  const toggleDocType = (docType: string) => {
    setSelectedDocTypes(prev =>
      prev.includes(docType)
        ? prev.filter(d => d !== docType)
        : [...prev, docType]
    );
  };

  const addCustomDocument = () => {
    if (newCustomDoc.trim()) {
      setCustomDocuments([...customDocuments, newCustomDoc.trim()]);
      setNewCustomDoc("");
    }
  };

  const removeCustomDocument = (index: number) => {
    setCustomDocuments(customDocuments.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Document Delivery</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="university">University *</Label>
            <Select
              value={formData.university_id}
              onValueChange={(value) => setFormData({ ...formData, university_id: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select university" />
              </SelectTrigger>
              <SelectContent>
                {universities.map((uni) => (
                  <SelectItem key={uni.id} value={uni.id}>
                    {uni.name_en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="delivery_date">Delivery Date</Label>
            <Input
              id="delivery_date"
              type="date"
              value={formData.delivery_date}
              onChange={(e) => setFormData({ ...formData, delivery_date: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Document Types * (3 copies per student will be created)</Label>
            <div className="border rounded-md p-4 space-y-3 max-h-64 overflow-y-auto">
              {DOCUMENT_TYPES.map((docType) => (
                <div key={docType}>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={docType}
                      checked={selectedDocTypes.includes(docType)}
                      onCheckedChange={() => toggleDocType(docType)}
                    />
                    <Label htmlFor={docType} className="cursor-pointer font-normal">
                      {docType}
                    </Label>
                  </div>
                  {docType === "Photos" && selectedDocTypes.includes("Photos") && (
                    <div className="ml-6 mt-2 flex items-center gap-2">
                      <Label htmlFor="picturesCount" className="text-sm">
                        Number of photos per student:
                      </Label>
                      <Input
                        id="picturesCount"
                        type="number"
                        min="1"
                        max="20"
                        value={picturesCount}
                        onChange={(e) => setPicturesCount(parseInt(e.target.value) || 4)}
                        className="w-20"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Total documents to prepare: {students.length * (selectedDocTypes.filter(d => d !== "Photos").length * 3 + (selectedDocTypes.includes("Photos") ? picturesCount * 3 : 0) + customDocuments.length * 3)}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Additional Custom Documents</Label>
            <div className="flex gap-2">
              <Input
                value={newCustomDoc}
                onChange={(e) => setNewCustomDoc(e.target.value)}
                placeholder="Enter custom document name..."
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomDocument();
                  }
                }}
              />
              <Button type="button" onClick={addCustomDocument} variant="outline">
                Add
              </Button>
            </div>
            {customDocuments.length > 0 && (
              <div className="flex flex-wrap gap-2 border rounded-md p-3">
                {customDocuments.map((doc, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-2">
                    <span>{doc}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeCustomDocument(index)}
                      className="h-4 w-4 p-0 hover:bg-transparent"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Additional notes about this delivery..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Delivery"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
