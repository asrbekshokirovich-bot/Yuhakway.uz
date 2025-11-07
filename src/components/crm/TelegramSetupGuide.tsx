import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Code, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface TelegramSetupGuideProps {
  projectId: string;
}

export function TelegramSetupGuide({ projectId }: TelegramSetupGuideProps) {
  const { toast } = useToast();
  const webhookUrl = `https://${projectId}.supabase.co/functions/v1/telegram-webhook`;
  
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  
  const [formData, setFormData] = useState({
    account_name: "",
    username: "",
    phone_number: "",
    bot_token_secret_name: "TELEGRAM_BOT_TOKEN_1"
  });

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from("telegram_accounts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAccounts(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading accounts",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleAddAccount = async () => {
    if (!formData.account_name || !formData.bot_token_secret_name) {
      toast({
        title: "Missing fields",
        description: "Please fill in Account Name and Bot Token Secret Name",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from("telegram_accounts")
        .insert([formData]);

      if (error) throw error;

      toast({
        title: "Account added",
        description: "Telegram account has been added successfully",
      });

      setFormData({
        account_name: "",
        username: "",
        phone_number: "",
        bot_token_secret_name: "TELEGRAM_BOT_TOKEN_1"
      });
      setShowAddForm(false);
      loadAccounts();
    } catch (error: any) {
      toast({
        title: "Error adding account",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Telegram account?")) return;

    try {
      const { error } = await supabase
        .from("telegram_accounts")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Account deleted",
        description: "Telegram account has been removed",
      });
      loadAccounts();
    } catch (error: any) {
      toast({
        title: "Error deleting account",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Telegram Accounts</CardTitle>
          <CardDescription>Manage your connected Telegram bot accounts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {accounts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account Name</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Bot Token</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">{account.account_name}</TableCell>
                    <TableCell>{account.username || "-"}</TableCell>
                    <TableCell>{account.phone_number || "-"}</TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {account.bot_token_secret_name}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge variant={account.is_active ? "default" : "secondary"}>
                        {account.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteAccount(account.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Alert>
              <AlertDescription>No Telegram accounts configured yet.</AlertDescription>
            </Alert>
          )}

          {showAddForm ? (
            <div className="border rounded-lg p-4 space-y-4">
              <h4 className="font-semibold">Add New Telegram Account</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Account Name *</Label>
                  <Input
                    value={formData.account_name}
                    onChange={(e) => setFormData({ ...formData, account_name: e.target.value })}
                    placeholder="e.g., Admin Bot 1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="e.g., @yuhaxwayadmin1_bot"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    value={formData.phone_number}
                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    placeholder="+998901234567"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Bot Token Secret Name *</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.bot_token_secret_name}
                    onChange={(e) => setFormData({ ...formData, bot_token_secret_name: e.target.value })}
                  >
                    <option value="TELEGRAM_BOT_TOKEN_1">TELEGRAM_BOT_TOKEN_1</option>
                    <option value="TELEGRAM_BOT_TOKEN_2">TELEGRAM_BOT_TOKEN_2</option>
                    <option value="TELEGRAM_BOT_TOKEN_3">TELEGRAM_BOT_TOKEN_3</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddAccount} disabled={loading}>
                  {loading ? "Adding..." : "Add Account"}
                </Button>
              </div>
            </div>
          ) : (
            <Button onClick={() => setShowAddForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Telegram Account
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Setup Instructions</CardTitle>
          <CardDescription>How to connect your Telegram bots</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Step 1: Create Telegram Bots</h4>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>Open Telegram and search for <Badge variant="outline">@BotFather</Badge></li>
                <li>Send the command <code className="bg-muted px-2 py-1 rounded">/newbot</code></li>
                <li>Follow the instructions to create a bot</li>
                <li>Save the bot token that @BotFather provides</li>
              </ol>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Step 2: Add Bot Tokens as Secrets</h4>
              <p className="text-sm text-muted-foreground mb-2">
                Update the secrets with your actual bot tokens:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                <li><code className="bg-muted px-2 py-1 rounded">TELEGRAM_BOT_TOKEN_1</code></li>
                <li><code className="bg-muted px-2 py-1 rounded">TELEGRAM_BOT_TOKEN_2</code></li>
                <li><code className="bg-muted px-2 py-1 rounded">TELEGRAM_BOT_TOKEN_3</code></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Step 3: Add Account in CRM</h4>
              <p className="text-sm text-muted-foreground">
                Use the form above to add each Telegram account with its corresponding bot token secret name.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
