import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Video, Mic, Phone, Search, Play, Download, Clock, User } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { VideoCallModal } from "./VideoCallModal";
import { useTranslation } from 'react-i18next';

interface Contact {
  id: string;
  full_name: string;
  telegram_username?: string;
  telegram_chat_id?: string;
  phone?: string;
  email?: string;
}

interface CallSession {
  id: string;
  session_id: string;
  caller_id: string;
  callee_id?: string;
  callee_chat_id?: string;
  call_type: 'video' | 'audio';
  status: string;
  started_at: string;
  ended_at?: string;
  duration?: number;
  recording_url?: string;
}

interface CallSessionWithProfiles extends CallSession {
  caller?: { full_name: string };
  callee?: { full_name: string };
}

export function CallsTab() {
  const { t } = useTranslation();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [callHistory, setCallHistory] = useState<CallSessionWithProfiles[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [callType, setCallType] = useState<'video' | 'audio'>('video');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContacts();
    loadCallHistory();
    setupRealtimeSubscription();
  }, []);

  const loadContacts = async () => {
    try {
      const { data: studentsData } = await supabase
        .from('profiles')
        .select('id, full_name, telegram_username, telegram_chat_id, phone, email')
        .eq('role', 'student')
        .order('full_name', { ascending: true });

      if (studentsData) {
        setContacts(studentsData);
      }
    } catch (error) {
      console.error('Error loading contacts:', error);
      toast.error('Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  const loadCallHistory = async () => {
    try {
      const { data } = await supabase
        .from('call_sessions')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(50);

      if (data) {
        setCallHistory(data as CallSessionWithProfiles[]);
      }
    } catch (error) {
      console.error('Error loading call history:', error);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('call-sessions-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'call_sessions',
        },
        () => {
          loadCallHistory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const startCall = (contact: Contact, type: 'video' | 'audio') => {
    if (!contact.telegram_chat_id) {
      toast.error('This contact does not have a Telegram account linked');
      return;
    }
    setSelectedContact(contact);
    setCallType(type);
    setShowVideoCall(true);
  };

  const downloadRecording = async (recordingUrl: string) => {
    try {
      const link = document.createElement('a');
      link.href = recordingUrl;
      link.download = `recording_${Date.now()}.webm`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Recording download started');
    } catch (error) {
      toast.error('Failed to download recording');
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const filteredContacts = contacts.filter(contact =>
    contact.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.telegram_username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Video & Audio Calls</h2>
          <p className="text-muted-foreground">Start video/audio calls with students</p>
        </div>
      </div>

      <Tabs defaultValue="contacts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="contacts">
            <Phone className="h-4 w-4 mr-2" />
            Contacts
          </TabsTrigger>
          <TabsTrigger value="history">
            <Clock className="h-4 w-4 mr-2" />
            Call History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search contacts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <div className="col-span-full text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
                <p className="text-muted-foreground mt-2">Loading contacts...</p>
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="col-span-full text-center py-8">
                <User className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground">No contacts found</p>
              </div>
            ) : (
              filteredContacts.map((contact) => (
                <Card key={contact.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {contact.full_name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-sm text-muted-foreground space-y-1">
                      {contact.email && <p>📧 {contact.email}</p>}
                      {contact.phone && <p>📱 {contact.phone}</p>}
                      {contact.telegram_username && (
                        <p>💬 @{contact.telegram_username}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startCall(contact, 'audio')}
                        className="flex-1"
                        disabled={!contact.telegram_chat_id}
                      >
                        <Mic className="h-4 w-4 mr-1" />
                        Audio
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => startCall(contact, 'video')}
                        className="flex-1"
                        disabled={!contact.telegram_chat_id}
                      >
                        <Video className="h-4 w-4 mr-1" />
                        Video
                      </Button>
                    </div>
                    {!contact.telegram_chat_id && (
                      <p className="text-xs text-muted-foreground text-center">
                        No Telegram linked
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <ScrollArea className="h-[600px]">
              <div className="divide-y">
                {callHistory.length === 0 ? (
                  <div className="p-8 text-center">
                    <Phone className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">No call history yet</p>
                  </div>
                ) : (
                  callHistory.map((call) => (
                    <div key={call.id} className="p-4 hover:bg-accent/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-full ${
                            call.call_type === 'video' ? 'bg-primary/10' : 'bg-secondary/10'
                          }`}>
                            {call.call_type === 'video' ? (
                              <Video className="h-5 w-5 text-primary" />
                            ) : (
                              <Mic className="h-5 w-5 text-secondary" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium">
                              Call Session
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span>
                                {format(new Date(call.started_at), 'MMM d, yyyy HH:mm')}
                              </span>
                              {call.duration && (
                                <>
                                  <span>•</span>
                                  <span>{formatDuration(call.duration)}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              call.status === 'ended' ? 'default' :
                              call.status === 'missed' ? 'destructive' :
                              call.status === 'rejected' ? 'secondary' : 'outline'
                            }
                          >
                            {call.status}
                          </Badge>
                          {call.recording_url && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => downloadRecording(call.recording_url!)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Video Call Modal */}
      {selectedContact && (
        <VideoCallModal
          isOpen={showVideoCall}
          onClose={() => {
            setShowVideoCall(false);
            setSelectedContact(null);
            loadCallHistory();
          }}
          recipientName={selectedContact.full_name}
          recipientChatId={selectedContact.telegram_chat_id || ''}
          callType={callType}
        />
      )}
    </div>
  );
}