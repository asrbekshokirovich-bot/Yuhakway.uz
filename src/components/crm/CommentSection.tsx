import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSquare, Send, AtSign, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

interface Comment {
  id: string;
  content: string;
  author_id: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  updated_at: string;
  author?: {
    full_name: string;
    email: string;
  };
  mentions?: Array<{
    id: string;
    mentioned_user_id: string;
    mentioned_user?: {
      full_name: string;
    };
  }>;
}

interface CommentSectionProps {
  entityType: "student" | "task" | "application";
  entityId: string;
}

export const CommentSection = ({ entityType, entityId }: CommentSectionProps) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [mentionSearch, setMentionSearch] = useState("");
  const [cursorPosition, setCursorPosition] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadComments();
    loadCurrentUser();
    loadStaffMembers();

    // Subscribe to real-time comment updates
    const channel = supabase
      .channel(`comments-${entityType}-${entityId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `entity_id=eq.${entityId}`
        },
        () => {
          loadComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [entityType, entityId]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setCurrentUser(data);
    }
  };

  const loadStaffMembers = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("role", ["admin", "counselor", "manager", "finance_manager"])
      .order("full_name");
    
    setStaffMembers(data || []);
  };

  const loadComments = async () => {
    try {
      const { data, error } = await supabase
        .from("comments")
        .select(`
          *,
          author:profiles!comments_author_id_fkey(full_name, email),
          mentions(
            id,
            mentioned_user_id,
            mentioned_user:profiles!mentions_mentioned_user_id_fkey(full_name)
          )
        `)
        .eq("entity_type", entityType)
        .eq("entity_id", entityId)
        .is("parent_id", null)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setComments(data || []);
    } catch (error) {
      console.error("Error loading comments:", error);
    }
  };

  const extractMentions = (text: string): string[] => {
    const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
    const mentions: string[] = [];
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      mentions.push(match[2]); // Extract user ID
    }

    return mentions;
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !currentUser) return;

    setLoading(true);
    try {
      // Extract mentions from the comment
      const mentionedUserIds = extractMentions(newComment);

      // Insert comment
      const { data: commentData, error: commentError } = await supabase
        .from("comments")
        .insert({
          content: newComment,
          author_id: currentUser.id,
          entity_type: entityType,
          entity_id: entityId
        })
        .select()
        .single();

      if (commentError) throw commentError;

      // Create mention records
      if (mentionedUserIds.length > 0 && commentData) {
        const mentionRecords = mentionedUserIds.map(userId => ({
          comment_id: commentData.id,
          mentioned_user_id: userId
        }));

        const { error: mentionsError } = await supabase
          .from("mentions")
          .insert(mentionRecords);

        if (mentionsError) {
          console.error("Error creating mentions:", mentionsError);
        }
      }

      toast.success("Comment added successfully");
      setNewComment("");
      loadComments();
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);

      if (error) throw error;

      toast.success("Comment deleted");
      loadComments();
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error("Failed to delete comment");
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const position = e.target.selectionStart;
    
    setNewComment(value);
    setCursorPosition(position);

    // Check if user is typing @mention
    const textBeforeCursor = value.substring(0, position);
    const lastAtSymbol = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtSymbol !== -1) {
      const textAfterAt = textBeforeCursor.substring(lastAtSymbol + 1);
      if (!textAfterAt.includes(' ') && !textAfterAt.includes('\n')) {
        setMentionSearch(textAfterAt);
        setShowMentions(true);
        return;
      }
    }
    
    setShowMentions(false);
  };

  const insertMention = (staff: any) => {
    const textBeforeCursor = newComment.substring(0, cursorPosition);
    const textAfterCursor = newComment.substring(cursorPosition);
    const lastAtSymbol = textBeforeCursor.lastIndexOf('@');
    
    const beforeAt = newComment.substring(0, lastAtSymbol);
    const mention = `@[${staff.full_name}](${staff.id})`;
    const newText = beforeAt + mention + ' ' + textAfterCursor;
    
    setNewComment(newText);
    setShowMentions(false);
    setMentionSearch("");
    
    // Focus back on textarea
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  };

  const renderCommentContent = (content: string) => {
    const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = mentionRegex.exec(content)) !== null) {
      // Add text before mention
      if (match.index > lastIndex) {
        parts.push(content.substring(lastIndex, match.index));
      }
      
      // Add mention badge
      parts.push(
        <Badge key={match.index} variant="secondary" className="mx-1">
          @{match[1]}
        </Badge>
      );
      
      lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }
    
    return <>{parts}</>;
  };

  const filteredStaff = staffMembers.filter(staff =>
    staff.full_name.toLowerCase().includes(mentionSearch.toLowerCase()) ||
    staff.email.toLowerCase().includes(mentionSearch.toLowerCase())
  );

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquare className="h-5 w-5" />
          Comments ({comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Comment Input */}
        <div className="space-y-2">
          <div className="relative">
            <Textarea
              ref={textareaRef}
              placeholder="Add a comment... Use @ to mention team members"
              value={newComment}
              onChange={handleTextareaChange}
              rows={3}
              className="resize-none"
            />
            
            {showMentions && filteredStaff.length > 0 && (
              <Card className="absolute bottom-full mb-2 w-full max-h-48 overflow-auto z-50 shadow-lg">
                <CardContent className="p-2">
                  {filteredStaff.map((staff) => (
                    <button
                      key={staff.id}
                      onClick={() => insertMention(staff)}
                      className="w-full text-left p-2 hover:bg-secondary rounded flex items-center gap-2"
                    >
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {staff.full_name.split(' ').map((n: string) => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{staff.full_name}</p>
                        <p className="text-xs text-muted-foreground truncate">{staff.email}</p>
                      </div>
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
          
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <AtSign className="h-3 w-3" />
              Type @ to mention team members
            </p>
            <Button 
              onClick={handleAddComment} 
              disabled={loading || !newComment.trim()}
              size="sm"
            >
              <Send className="h-4 w-4 mr-2" />
              Post Comment
            </Button>
          </div>
        </div>

        {/* Comments List */}
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 p-3 rounded-lg bg-secondary/30">
              <Avatar className="h-8 w-8 flex-shrink-0">
                <AvatarFallback>
                  {comment.author?.full_name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <p className="text-sm font-medium">{comment.author?.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(comment.created_at).toLocaleString()}
                    </p>
                  </div>
                  
                  {currentUser?.id === comment.author_id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteComment(comment.id)}
                    >
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  )}
                </div>
                
                <p className="text-sm whitespace-pre-wrap break-words">
                  {renderCommentContent(comment.content)}
                </p>
              </div>
            </div>
          ))}
          
          {comments.length === 0 && (
            <p className="text-center text-muted-foreground py-8 text-sm">
              No comments yet. Be the first to comment!
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};