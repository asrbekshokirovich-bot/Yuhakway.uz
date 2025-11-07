import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { AddShowcaseVideoModal } from "./AddShowcaseVideoModal";
import { useToast } from "@/hooks/use-toast";

export const ShowcaseVideosTab = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: videos, isLoading } = useQuery({
    queryKey: ['showcase-videos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('showcase_videos')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('showcase_videos')
        .update({ is_active })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['showcase-videos'] });
      toast({
        title: "Success",
        description: "Video status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update video status",
        variant: "destructive",
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('showcase_videos')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['showcase-videos'] });
      toast({
        title: "Success",
        description: "Video deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete video",
        variant: "destructive",
      });
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Homepage Management</h2>
          <p className="text-muted-foreground">Manage content displayed on the homepage</p>
        </div>
      </div>

      {/* Tabs for different sections */}
      <div className="border-b">
        <div className="flex gap-4">
          <button className="px-4 py-2 border-b-2 border-primary font-semibold">
            Showcase Videos
          </button>
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold">Videos</h3>
          <Button onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Video
          </Button>
        </div>

        {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="grid gap-6">
          {videos?.map((video) => (
            <Card key={video.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      {video.title_en}
                      {!video.is_active && (
                        <span className="text-xs px-2 py-1 bg-muted text-muted-foreground rounded">
                          Inactive
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Category: {video.category} • Duration: {video.duration}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleActiveMutation.mutate({ 
                        id: video.id, 
                        is_active: !video.is_active 
                      })}
                    >
                      {video.is_active ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        setEditingVideo(video);
                        setIsAddModalOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this video?')) {
                          deleteMutation.mutate(video.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  <img 
                    src={video.thumbnail_url} 
                    alt={video.title_en}
                    className="w-48 h-32 object-cover rounded"
                  />
                  <div className="flex-1">
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="font-semibold">Video URL:</span>
                        <a 
                          href={video.video_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="ml-2 text-primary hover:underline"
                        >
                          {video.video_url}
                        </a>
                      </div>
                      <div>
                        <span className="font-semibold">Display Order:</span>
                        <span className="ml-2">{video.display_order}</span>
                      </div>
                      {video.title_uz && (
                        <div>
                          <span className="font-semibold">Title (UZ):</span>
                          <span className="ml-2">{video.title_uz}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {videos?.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No videos added yet. Click "Add Video" to get started.</p>
              </CardContent>
            </Card>
          )}
        </div>
        )}
      </div>

      <AddShowcaseVideoModal
        open={isAddModalOpen}
        onOpenChange={(open) => {
          setIsAddModalOpen(open);
          if (!open) setEditingVideo(null);
        }}
        editingVideo={editingVideo}
      />
    </div>
  );
};
