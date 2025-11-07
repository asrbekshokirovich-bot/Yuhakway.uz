import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Send, MessageSquare, Phone, Users } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { TelegramWebhookSetup } from "./TelegramWebhookSetup";
import { useTranslation } from 'react-i18next';

interface Message {
  id: string;
  message: string;
  created_at: string;
  platform: string;
  platform_username: string;
  platform_chat_id: string;
  direction: 'incoming' | 'outgoing';
  is_read: boolean;
  message_type: string;
  from_user_id: string;
  telegram_account_id: string | null;
  is_from_lead: boolean;
}

interface Conversation {
  chatId: string;
  username: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  platform: string;
  isLead: boolean;
  telegramAccountId: string | null;
  profileId: string;
}

interface TelegramAccount {
  id: string;
  account_name: string;
  phone_number: string | null;
  username: string | null;
}

export function MessagesTab() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [telegramAccounts, setTelegramAccounts] = useState<TelegramAccount[]>([]);
  const [activeTab, setActiveTab] = useState<string>("all");
  const { t } = useTranslation();

  useEffect(() => {
    loadTelegramAccounts();
    loadConversations();
    setupRealtimeSubscription();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation);
    }
  }, [selectedConversation]);

  const loadTelegramAccounts = async () => {
    const { data } = await supabase
      .from('telegram_accounts')
      .select('*')
      .eq('is_active', true);
    
    if (data) {
      setTelegramAccounts(data);
      if (data.length > 0 && activeTab === "all") {
        setActiveTab(data[0].id);
      }
    }
  };

  const loadConversations = async () => {
    setLoading(true);
    
    const { data: communications } = await supabase
      .from('communications')
      .select('*')
      .eq('platform', 'telegram')
      .order('created_at', { ascending: false });

    if (communications) {
      // Group by chat ID
      const conversationMap = new Map<string, Conversation>();
      
      communications.forEach((comm) => {
        const chatId = comm.platform_chat_id;
        if (!chatId) return;

        const existing = conversationMap.get(chatId);
        if (!existing || new Date(comm.created_at) > new Date(existing.lastMessageTime)) {
          conversationMap.set(chatId, {
            chatId,
            username: comm.platform_username || 'Unknown User',
            lastMessage: comm.message,
            lastMessageTime: comm.created_at,
            unreadCount: communications.filter(
              (c) => c.platform_chat_id === chatId && !c.is_read && c.direction === 'incoming'
            ).length,
            platform: comm.platform,
            isLead: comm.is_from_lead || false,
            telegramAccountId: comm.telegram_account_id,
            profileId: comm.from_user_id,
          });
        }
      });

      setConversations(Array.from(conversationMap.values()));
    }
    
    setLoading(false);
  };

  const loadMessages = async (chatId: string) => {
    const { data } = await supabase
      .from('communications')
      .select('*')
      .eq('platform_chat_id', chatId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data as Message[]);
      
      // Mark messages as read
      await supabase
        .from('communications')
        .update({ is_read: true })
        .eq('platform_chat_id', chatId)
        .eq('direction', 'incoming')
        .eq('is_read', false);
      
      loadConversations(); // Refresh unread counts
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('communications-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'communications',
        },
        () => {
          loadConversations();
          if (selectedConversation) {
            loadMessages(selectedConversation);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const conversation = conversations.find((c) => c.chatId === selectedConversation);
    if (!conversation) return;

    try {
      // Determine which function to use based on account type
      const account = telegramAccounts.find(a => a.id === conversation.telegramAccountId);
      const functionName = account?.phone_number 
        ? 'send-telegram-client-message'  // Personal account
        : 'send-telegram-message';         // Bot account

      const { error } = await supabase.functions.invoke(functionName, {
        body: {
          chatId: selectedConversation,
          message: newMessage,
          telegramAccountId: conversation.telegramAccountId,
          username: conversation.username,
        },
      });

      if (error) throw error;

      setNewMessage("");
      toast.success(t('messages.messageSent'));
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(t('messages.messageFailed'));
    }
  };

  const filteredConversations = conversations.filter((conv) => {
    if (activeTab === "all") return true;
    if (activeTab === "leads") return conv.isLead;
    return conv.telegramAccountId === activeTab;
  });

  return (
    <div className="space-y-4">
      <TelegramWebhookSetup />
      
      <div className="h-[calc(100vh-20rem)] flex gap-4">
        {/* Conversations List */}
        <Card className="w-1/3 flex flex-col">
          <div className="p-4 border-b">
            <h3 className="font-semibold mb-4">{t('messages.title')}</h3>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <ScrollArea className="w-full">
              <TabsList className="inline-flex w-max min-w-full h-auto p-1">
                <TabsTrigger value="all" className="flex-shrink-0">{t('common.all')}</TabsTrigger>
                <TabsTrigger value="leads" className="flex-shrink-0">
                  <Users className="h-4 w-4 mr-1" />
                  {t('common.leads')}
                </TabsTrigger>
                {telegramAccounts.map((account) => (
                  <TabsTrigger key={account.id} value={account.id} className="flex-shrink-0">
                    <Phone className="h-4 w-4 mr-1" />
                    {account.account_name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </ScrollArea>
          </Tabs>
        </div>
        
        <ScrollArea className="flex-1">
          {loading ? (
            <div className="p-4 text-center text-muted-foreground">{t('common.loading')}</div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>{t('messages.noConversations')}</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredConversations.map((conv) => (
                <button
                  key={conv.chatId}
                  onClick={() => setSelectedConversation(conv.chatId)}
                  className={`w-full p-4 text-left hover:bg-accent transition-colors ${
                    selectedConversation === conv.chatId ? 'bg-accent' : ''
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{conv.username}</span>
                      {conv.isLead && (
                        <Badge variant="secondary" className="text-xs">{t('messages.lead')}</Badge>
                      )}
                    </div>
                    {conv.unreadCount > 0 && (
                      <Badge variant="default" className="rounded-full h-5 w-5 p-0 flex items-center justify-center">
                        {conv.unreadCount}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {format(new Date(conv.lastMessageTime), 'MMM d, HH:mm')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* Messages Area */}
      <Card className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            <div className="p-4 border-b">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">
                  {conversations.find((c) => c.chatId === selectedConversation)?.username}
                </h3>
                <Badge variant="outline">Telegram</Badge>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.direction === 'outgoing' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        msg.direction === 'outgoing'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <p>{msg.message}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {format(new Date(msg.created_at), 'HH:mm')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="p-4 border-t flex gap-2">
              <Input
                placeholder={t('messages.typeMessage')}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              />
              <Button onClick={sendMessage}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p>{t('messages.selectConversation')}</p>
            </div>
          </div>
        )}
      </Card>
      </div>
    </div>
  );
}
