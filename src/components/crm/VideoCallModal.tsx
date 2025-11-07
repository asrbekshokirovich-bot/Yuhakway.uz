import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Video, VideoOff, Mic, MicOff, PhoneOff, MonitorUp, MonitorOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

interface VideoCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientName: string;
  recipientChatId: string;
  callType: 'video' | 'audio';
}

export function VideoCallModal({ 
  isOpen, 
  onClose, 
  recipientName, 
  recipientChatId,
  callType 
}: VideoCallModalProps) {
  const { t } = useTranslation();
  const [isVideoEnabled, setIsVideoEnabled] = useState(callType === 'video');
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [callStatus, setCallStatus] = useState<'connecting' | 'active' | 'ended'>('connecting');
  const [callDuration, setCallDuration] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    if (isOpen) {
      initializeCall();
    }
    return () => {
      cleanup();
    };
  }, [isOpen]);

  useEffect(() => {
    if (callStatus === 'active') {
      const interval = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [callStatus]);

  const initializeCall = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create call session
      const newSessionId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const { error: sessionError } = await supabase
        .from('call_sessions')
        .insert({
          session_id: newSessionId,
          caller_id: user.id,
          callee_chat_id: recipientChatId,
          call_type: callType,
          status: 'initiated'
        });

      if (sessionError) throw sessionError;
      setSessionId(newSessionId);

      // Get user media
      const stream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video',
        audio: true
      });

      mediaStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // Start recording automatically
      startRecording(stream);
      
      // Update status to active
      await supabase
        .from('call_sessions')
        .update({ status: 'ongoing' })
        .eq('session_id', newSessionId);
      
      setCallStatus('active');
      startTimeRef.current = Date.now();
      
      toast.success(t('calls.callStarted'));
    } catch (error: any) {
      console.error('Error initializing call:', error);
      toast.error(t('calls.callFailed'));
      onClose();
    }
  };

  const startRecording = (stream: MediaStream) => {
    try {
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        await saveRecording();
      };

      mediaRecorder.start(1000); // Collect data every second
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error(t('calls.recordingFailed'));
    }
  };

  const saveRecording = async () => {
    if (recordedChunksRef.current.length === 0 || !sessionId) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const fileName = `${user.id}/${sessionId}_${Date.now()}.webm`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('call-recordings')
        .upload(fileName, blob);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('call-recordings')
        .getPublicUrl(fileName);

      // Update call session with recording URL
      await supabase
        .from('call_sessions')
        .update({ recording_url: urlData.publicUrl })
        .eq('session_id', sessionId);

      toast.success(t('calls.recordingSaved'));
    } catch (error) {
      console.error('Error saving recording:', error);
      toast.error(t('calls.recordingSaveFailed'));
    }
  };

  const toggleVideo = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !isVideoEnabled;
      });
      setIsVideoEnabled(!isVideoEnabled);
    }
  };

  const toggleAudio = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !isAudioEnabled;
      });
      setIsAudioEnabled(!isAudioEnabled);
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        // Start screen sharing
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false
        } as any);

        screenStreamRef.current = screenStream;
        
        // Replace video track with screen track
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }

        // Handle when user stops sharing via browser UI
        screenStream.getVideoTracks()[0].onended = () => {
          stopScreenShare();
        };

        setIsScreenSharing(true);
        toast.success('Screen sharing started');
      } else {
        stopScreenShare();
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
      toast.error('Failed to share screen');
    }
  };

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
    }

    // Restore camera video
    if (localVideoRef.current && mediaStreamRef.current) {
      localVideoRef.current.srcObject = mediaStreamRef.current;
    }

    setIsScreenSharing(false);
    toast.success('Screen sharing stopped');
  };

  const endCall = async () => {
    try {
      // Stop recording
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }

      // Update call session
      if (sessionId) {
        await supabase
          .from('call_sessions')
          .update({ 
            status: 'ended',
            ended_at: new Date().toISOString()
          })
          .eq('session_id', sessionId);
      }

      setCallStatus('ended');
      toast.success(t('calls.callEnded'));
      
      setTimeout(() => {
        cleanup();
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error ending call:', error);
      cleanup();
      onClose();
    }
  };

  const cleanup = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    recordedChunksRef.current = [];
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && endCall()}>
      <DialogContent className="max-w-4xl h-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{recipientName}</span>
            {callStatus === 'active' && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-normal text-muted-foreground">
                  {formatDuration(callDuration)}
                </span>
                {isRecording && (
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs text-muted-foreground">Recording</span>
                  </div>
                )}
              </div>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 grid grid-cols-2 gap-4">
          {/* Local video */}
          <div className="relative bg-muted rounded-lg overflow-hidden">
            {callType === 'video' ? (
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Mic className="h-24 w-24 text-muted-foreground" />
              </div>
            )}
            <div className="absolute bottom-4 left-4 bg-background/80 px-2 py-1 rounded text-sm">
              You
            </div>
          </div>

          {/* Remote video placeholder */}
          <div className="relative bg-muted rounded-lg overflow-hidden">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {callStatus === 'connecting' && (
                <>
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4" />
                  <p className="text-muted-foreground">Connecting...</p>
                </>
              )}
              {callStatus === 'active' && (
                <p className="text-muted-foreground">Waiting for {recipientName}...</p>
              )}
            </div>
            <div className="absolute bottom-4 left-4 bg-background/80 px-2 py-1 rounded text-sm">
              {recipientName}
            </div>
          </div>
        </div>

        {/* Call controls */}
        <div className="flex items-center justify-center gap-4 pt-4">
          {callType === 'video' && (
            <>
              <Button
                variant={isVideoEnabled ? "default" : "destructive"}
                size="lg"
                onClick={toggleVideo}
                className="rounded-full h-14 w-14"
              >
                {isVideoEnabled ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
              </Button>

              <Button
                variant={isScreenSharing ? "default" : "outline"}
                size="lg"
                onClick={toggleScreenShare}
                className="rounded-full h-14 w-14"
              >
                {isScreenSharing ? <MonitorOff className="h-6 w-6" /> : <MonitorUp className="h-6 w-6" />}
              </Button>
            </>
          )}
          
          <Button
            variant={isAudioEnabled ? "default" : "destructive"}
            size="lg"
            onClick={toggleAudio}
            className="rounded-full h-14 w-14"
          >
            {isAudioEnabled ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
          </Button>
          
          <Button
            variant="destructive"
            size="lg"
            onClick={endCall}
            className="rounded-full h-16 w-16"
            disabled={callStatus === 'ended'}
          >
            <PhoneOff className="h-7 w-7" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}