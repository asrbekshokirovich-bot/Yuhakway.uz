import { useState, useEffect } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Mention {
  id: string;
  comment_id: string;
  is_read: boolean;
  created_at: string;
  comment: {
    content: string;
    entity_type: string;
    entity_id: string;
    author: {
      full_name: string;
    };
  };
}

export const MentionsNotification = () => {
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUserId) {
      loadMentions();

      // Subscribe to real-time mention updates
      const channel = supabase
        .channel(`mentions-${currentUserId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'mentions',
            filter: `mentioned_user_id=eq.${currentUserId}`
          },
          () => {
            loadMentions();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [currentUserId]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);
    }
  };

  const loadMentions = async () => {
    if (!currentUserId) return;

    try {
      const { data, error } = await supabase
        .from("mentions")
        .select(`
          id,
          comment_id,
          is_read,
          created_at,
          comment:comments!mentions_comment_id_fkey(
            content,
            entity_type,
            entity_id,
            author:profiles!comments_author_id_fkey(full_name)
          )
        `)
        .eq("mentioned_user_id", currentUserId)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      setMentions(data || []);
      setUnreadCount(data?.length || 0);
    } catch (error) {
      console.error("Error loading mentions:", error);
    }
  };

  const markAsRead = async (mentionId: string) => {
    try {
      const { error } = await supabase
        .from("mentions")
        .update({ is_read: true })
        .eq("id", mentionId);

      if (error) throw error;

      loadMentions();
    } catch (error) {
      console.error("Error marking mention as read:", error);
      toast.error("Failed to mark as read");
    }
  };

  const markAllAsRead = async () => {
    if (!currentUserId) return;

    try {
      const { error } = await supabase
        .from("mentions")
        .update({ is_read: true })
        .eq("mentioned_user_id", currentUserId)
        .eq("is_read", false);

      if (error) throw error;

      toast.success("All mentions marked as read");
      loadMentions();
    } catch (error) {
      console.error("Error marking all as read:", error);
      toast.error("Failed to mark all as read");
    }
  };

  const stripMentionMarkup = (content: string) => {
    return content.replace(/@\[([^\]]+)\]\(([^)]+)\)/g, '@$1');
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold">Mentions</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-xs"
            >
              Mark all as read
            </Button>
          )}
        </div>
        
        <div className="max-h-96 overflow-y-auto">
          {mentions.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No unread mentions
            </div>
          ) : (
            mentions.map((mention) => (
              <Card
                key={mention.id}
                className="border-0 border-b rounded-none cursor-pointer hover:bg-secondary/50 transition-colors"
                onClick={() => markAsRead(mention.id)}
              >
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">
                        {mention.comment.author.full_name} mentioned you
                      </p>
                      <Badge variant="outline" className="text-xs shrink-0">
                        {mention.comment.entity_type}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {stripMentionMarkup(mention.comment.content)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(mention.created_at).toLocaleString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};