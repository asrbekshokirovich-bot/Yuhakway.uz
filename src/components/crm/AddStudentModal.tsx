import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AddStudentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function AddStudentModal({ open, onOpenChange, onSuccess }: AddStudentModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    telegram_username: "",
    birth_date: "",
    address: "",
    office_location: "",
    target_country: "",
    education_level: "",
    english_proficiency: "",
    korean_proficiency: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Generate cryptographically secure temporary password
      const array = new Uint8Array(16);
      crypto.getRandomValues(array);
      const temporaryPassword = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('').slice(0, 12) + "Aa1!";
      
      // Create a new user account through Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: temporaryPassword,
        options: {
          data: {
            full_name: formData.full_name,
          },
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        // Update profile to mark as confirmed student (not a lead)
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            phone: formData.phone,
            telegram_username: formData.telegram_username,
            birth_date: formData.birth_date || null,
            address: formData.address,
            office_location: formData.office_location,
            is_lead: false,
            lead_source: 'staff_created',
            converted_at: new Date().toISOString(),
          })
          .eq("id", authData.user.id);

        if (profileError) throw profileError;

        // Create student details if education info provided
        if (formData.target_country || formData.education_level || formData.english_proficiency || formData.korean_proficiency) {
          const { error: detailsError } = await supabase
            .from("student_details")
            .insert({
              student_id: authData.user.id,
              target_country: formData.target_country,
              education_level: formData.education_level,
              english_proficiency: formData.english_proficiency,
              korean_proficiency: formData.korean_proficiency,
            });

          if (detailsError) throw detailsError;
        }

        toast.success("Student created successfully! They will receive an email to set their password.");
        onSuccess();
        onOpenChange(false);
        setFormData({
          full_name: "",
          email: "",
          phone: "",
          telegram_username: "",
          birth_date: "",
          address: "",
          office_location: "",
          target_country: "",
          education_level: "",
          english_proficiency: "",
          korean_proficiency: ""
        });
      }
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error.message || "Failed to add student");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Student</DialogTitle>
          <DialogDescription>
            Create a new student account. They will receive an email to set up their password.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="full_name">Full Name *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>

            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@example.com"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+998 90 123 45 67"
              />
            </div>

            <div>
              <Label htmlFor="telegram_username">Telegram Username</Label>
              <Input
                id="telegram_username"
                value={formData.telegram_username}
                onChange={(e) => setFormData({ ...formData, telegram_username: e.target.value })}
                placeholder="@username"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="birth_date">Birth Date</Label>
              <Input
                id="birth_date"
                type="date"
                value={formData.birth_date}
                onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="office_location">Office Location</Label>
              <Select
                value={formData.office_location}
                onValueChange={(value) => setFormData({ ...formData, office_location: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select office" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Tashkent">Tashkent</SelectItem>
                  <SelectItem value="Fergana">Fergana</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Full address"
              rows={2}
            />
          </div>

          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Education Details</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="target_country">Target Country</Label>
                <Input
                  id="target_country"
                  value={formData.target_country}
                  onChange={(e) => setFormData({ ...formData, target_country: e.target.value })}
                  placeholder="e.g., South Korea"
                />
              </div>

              <div>
                <Label htmlFor="education_level">Education Level</Label>
                <Select
                  value={formData.education_level}
                  onValueChange={(value) => setFormData({ ...formData, education_level: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high_school">High School</SelectItem>
                    <SelectItem value="bachelor">Bachelor's</SelectItem>
                    <SelectItem value="master">Master's</SelectItem>
                    <SelectItem value="phd">PhD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <Label htmlFor="english_proficiency">English Proficiency</Label>
                <Select
                  value={formData.english_proficiency}
                  onValueChange={(value) => setFormData({ ...formData, english_proficiency: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="e.g., IELTS 6.5" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A1">A1 - Beginner</SelectItem>
                    <SelectItem value="A2">A2 - Elementary</SelectItem>
                    <SelectItem value="B1">B1 - Intermediate</SelectItem>
                    <SelectItem value="B2">B2 - Upper Intermediate</SelectItem>
                    <SelectItem value="C1">C1 - Advanced</SelectItem>
                    <SelectItem value="C2">C2 - Proficient</SelectItem>
                    <SelectItem value="IELTS 5.0">IELTS 5.0</SelectItem>
                    <SelectItem value="IELTS 5.5">IELTS 5.5</SelectItem>
                    <SelectItem value="IELTS 6.0">IELTS 6.0</SelectItem>
                    <SelectItem value="IELTS 6.5">IELTS 6.5</SelectItem>
                    <SelectItem value="IELTS 7.0">IELTS 7.0</SelectItem>
                    <SelectItem value="IELTS 7.5+">IELTS 7.5+</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="korean_proficiency">Korean Proficiency</Label>
                <Select
                  value={formData.korean_proficiency}
                  onValueChange={(value) => setFormData({ ...formData, korean_proficiency: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="e.g., TOPIK 3" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">Beginner</SelectItem>
                    <SelectItem value="Elementary">Elementary</SelectItem>
                    <SelectItem value="TOPIK 1">TOPIK 1</SelectItem>
                    <SelectItem value="TOPIK 2">TOPIK 2</SelectItem>
                    <SelectItem value="TOPIK 3">TOPIK 3</SelectItem>
                    <SelectItem value="TOPIK 4">TOPIK 4</SelectItem>
                    <SelectItem value="TOPIK 5">TOPIK 5</SelectItem>
                    <SelectItem value="TOPIK 6">TOPIK 6</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Student"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
