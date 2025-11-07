import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Upload } from "lucide-react";

interface AddShowcaseVideoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingVideo?: any;
}

export const AddShowcaseVideoModal = ({ open, onOpenChange, editingVideo }: AddShowcaseVideoModalProps) => {
  const [formData, setFormData] = useState({
    title_en: "",
    title_uz: "",
    title_ru: "",
    title_ko: "",
    video_url: "",
    thumbnail_url: "",
    category: "",
    duration: "",
    display_order: 0,
  });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (editingVideo) {
      setFormData({
        title_en: editingVideo.title_en || "",
        title_uz: editingVideo.title_uz || "",
        title_ru: editingVideo.title_ru || "",
        title_ko: editingVideo.title_ko || "",
        video_url: editingVideo.video_url || "",
        thumbnail_url: editingVideo.thumbnail_url || "",
        category: editingVideo.category || "",
        duration: editingVideo.duration || "",
        display_order: editingVideo.display_order || 0,
      });
    } else {
      setFormData({
        title_en: "",
        title_uz: "",
        title_ru: "",
        title_ko: "",
        video_url: "",
        thumbnail_url: "",
        category: "",
        duration: "",
        display_order: 0,
      });
    }
    setThumbnailFile(null);
  }, [editingVideo, open]);

  const uploadThumbnail = async (file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError, data } = await supabase.storage
      .from('video-thumbnails')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('video-thumbnails')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      setUploading(true);
      
      let thumbnail_url = formData.thumbnail_url;
      
      if (thumbnailFile) {
        thumbnail_url = await uploadThumbnail(thumbnailFile);
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const videoData = {
        ...formData,
        thumbnail_url,
        created_by: user.id,
      };

      if (editingVideo) {
        const { error } = await supabase
          .from('showcase_videos')
          .update(videoData)
          .eq('id', editingVideo.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('showcase_videos')
          .insert([videoData]);
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['showcase-videos'] });
      toast({
        title: "Success",
        description: editingVideo ? "Video updated successfully" : "Video added successfully",
      });
      onOpenChange(false);
      setUploading(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save video",
        variant: "destructive",
      });
      setUploading(false);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingVideo ? "Edit Video" : "Add New Video"}</DialogTitle>
          <DialogDescription>
            Fill in the details for the showcase video
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="title_en">Title (English) *</Label>
              <Input
                id="title_en"
                value={formData.title_en}
                onChange={(e) => setFormData({ ...formData, title_en: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="title_uz">Title (Uzbek)</Label>
              <Input
                id="title_uz"
                value={formData.title_uz}
                onChange={(e) => setFormData({ ...formData, title_uz: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="title_ru">Title (Russian)</Label>
              <Input
                id="title_ru"
                value={formData.title_ru}
                onChange={(e) => setFormData({ ...formData, title_ru: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="title_ko">Title (Korean)</Label>
              <Input
                id="title_ko"
                value={formData.title_ko}
                onChange={(e) => setFormData({ ...formData, title_ko: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="video_url">Video URL *</Label>
            <Input
              id="video_url"
              value={formData.video_url}
              onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
              placeholder="https://youtube.com/watch?v=..."
              required
            />
          </div>

          <div>
            <Label htmlFor="thumbnail">Thumbnail Image *</Label>
            <div className="space-y-2">
              <Input
                id="thumbnail"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setThumbnailFile(file);
                }}
              />
              {formData.thumbnail_url && !thumbnailFile && (
                <div className="flex items-center gap-2">
                  <img 
                    src={formData.thumbnail_url} 
                    alt="Current thumbnail" 
                    className="w-32 h-20 object-cover rounded"
                  />
                  <span className="text-sm text-muted-foreground">Current thumbnail</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">Category *</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., Sunday Events"
                required
              />
            </div>
            <div>
              <Label htmlFor="duration">Duration *</Label>
              <Input
                id="duration"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                placeholder="e.g., 12:45"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="display_order">Display Order</Label>
            <Input
              id="display_order"
              type="number"
              value={formData.display_order}
              onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={uploading}>
              Cancel
            </Button>
            <Button onClick={() => saveMutation.mutate()} disabled={uploading}>
              {uploading ? (
                "Saving..."
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  {editingVideo ? "Update" : "Add"} Video
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
