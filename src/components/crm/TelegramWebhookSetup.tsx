import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export const TelegramWebhookSetup = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const setupWebhooks = async () => {
    setLoading(true);
    setResults([]);
    
    try {
      const { data, error } = await supabase.functions.invoke('setup-telegram-webhooks');
      
      if (error) throw error;
      
      setResults(data.results || []);
      
      const allSuccess = data.results?.every((r: any) => r.success);
      
      toast({
        title: allSuccess ? "Success!" : "Partial Success",
        description: allSuccess 
          ? "All Telegram webhooks have been set up successfully."
          : "Some webhooks were set up. Check the results below.",
        variant: allSuccess ? "default" : "destructive",
      });
    } catch (error: any) {
      console.error('Error setting up webhooks:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to set up webhooks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Telegram Webhook Setup</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Click the button below to automatically configure webhooks for all three Telegram bots.
      </p>
      
      <Button 
        onClick={setupWebhooks} 
        disabled={loading}
        className="mb-4"
      >
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {loading ? "Setting up..." : "Setup All Webhooks"}
      </Button>

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((result, index) => (
            <div 
              key={index}
              className={`p-3 rounded-md text-sm ${
                result.success 
                  ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300' 
                  : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300'
              }`}
            >
              <div className="font-medium">{result.bot}</div>
              <div className="text-xs mt-1">{result.message}</div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
