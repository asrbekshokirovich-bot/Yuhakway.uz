import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, Trash2, Shield, Search, Mail, UserCog } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface StaffMember {
  id: string;
  email: string;
  full_name: string;
  role: string;
  phone?: string;
  created_at: string;
  office_location?: string;
}

interface RoleUpdate {
  userId: string;
  currentRole: string;
  newRole: string;
}

export const StaffManagementTab = () => {
  const { toast } = useToast();
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<string>("");

  // Invite form state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<string>("counselor");
  const [inviteOfficeLocation, setInviteOfficeLocation] = useState("");

  useEffect(() => {
    loadStaffMembers();
  }, []);

  const loadStaffMembers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .in("role", ["admin", "counselor", "finance_manager", "manager"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      setStaffMembers(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading staff",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleInviteStaff = async () => {
    if (!inviteEmail || !inviteName || !inviteRole) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Generate cryptographically secure temporary password
      const array = new Uint8Array(16);
      crypto.getRandomValues(array);
      const temporaryPassword = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('').slice(0, 12) + "Aa1!";
      
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: inviteEmail,
        password: temporaryPassword,
        options: {
          data: {
            full_name: inviteName,
          },
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });

      if (signUpError) throw signUpError;

      if (authData.user) {
        // Update the profile with additional information
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            full_name: inviteName,
            role: inviteRole as any,
            office_location: inviteOfficeLocation || null,
            is_lead: false,
          })
          .eq("id", authData.user.id);

        if (profileError) throw profileError;

        // Add role to user_roles table if admin, counselor, finance_manager, or manager
        if (["admin", "counselor", "finance_manager", "manager"].includes(inviteRole)) {
          const { error: roleError } = await supabase
            .from("user_roles")
            .insert({
              user_id: authData.user.id,
              role: inviteRole as any,
            });

          if (roleError && !roleError.message.includes("duplicate")) {
            console.warn("Role assignment warning:", roleError);
          }
        }

        toast({
          title: "Staff member invited",
          description: `${inviteName} has been invited. They will receive an email to set their password.`,
        });

        // Reset form
        setInviteEmail("");
        setInviteName("");
        setInviteRole("counselor");
        setInviteOfficeLocation("");
        setShowInviteDialog(false);
        loadStaffMembers();
      }
    } catch (error: any) {
      toast({
        title: "Error inviting staff",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (
    staffId: string, 
    currentRole: string, 
    updatedRole: "admin" | "counselor" | "finance_manager" | "manager"
  ) => {
    setLoading(true);
    try {
      // Update profile role
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ role: updatedRole })
        .eq("id", staffId);

      if (profileError) throw profileError;

      // Delete old role from user_roles
      await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", staffId);

      // Add new role to user_roles
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({
          user_id: staffId,
          role: updatedRole,
        });

      if (roleError && !roleError.message.includes("duplicate")) {
        console.warn("Role assignment warning:", roleError);
      }

      toast({
        title: "Role updated",
        description: `Staff member role has been updated to ${updatedRole.replace("_", " ")}`,
      });

      setEditingRole(null);
      setNewRole("");
      loadStaffMembers();
    } catch (error: any) {
      toast({
        title: "Error updating role",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStaff = async () => {
    if (!selectedStaff) return;

    setLoading(true);
    try {
      // Call the edge function to delete the user
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId: selectedStaff.id },
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Failed to delete user');
      }

      toast({
        title: "Staff member removed",
        description: `${selectedStaff.full_name} has been removed from the system.`,
      });

      setDeleteDialogOpen(false);
      setSelectedStaff(null);
      loadStaffMembers();
    } catch (error: any) {
      toast({
        title: "Error removing staff",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    const colors: { [key: string]: string } = {
      admin: "bg-purple-500 text-white",
      counselor: "bg-blue-500 text-white",
      finance_manager: "bg-green-500 text-white",
      manager: "bg-orange-500 text-white",
    };
    return colors[role] || "bg-gray-500 text-white";
  };

  const filteredStaff = staffMembers.filter((staff) =>
    staff.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    staff.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    staff.role?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Role & Permission Management
          </CardTitle>
          <CardDescription>
            Manage staff roles to control access to different sections of the CRM
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-semibold mb-1">Finance Access (Restricted)</p>
                <p className="text-muted-foreground">
                  Only <strong>Admin</strong> and <strong>Finance Manager</strong> roles can view and edit financial data and transactions.
                </p>
              </div>
              <div>
                <p className="font-semibold mb-1">Student Card Editing (All Staff)</p>
                <p className="text-muted-foreground">
                  All staff members (Counselors, Managers, Admins, Finance Managers) can view and edit student cards and information.
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              💡 Tip: Click "Change Role" next to any staff member to update their permissions.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Staff Management</h2>
          <p className="text-muted-foreground">Manage staff accounts and permissions</p>
        </div>
        <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Invite Staff
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite New Staff Member</DialogTitle>
              <DialogDescription>
                Create a new staff account. They will receive an email to set their password.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Enter full name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="email@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select value={inviteRole} onValueChange={setInviteRole}>
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="counselor">Counselor</SelectItem>
                    <SelectItem value="finance_manager">Finance Manager</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Office Location</Label>
                <Input
                  id="location"
                  value={inviteOfficeLocation}
                  onChange={(e) => setInviteOfficeLocation(e.target.value)}
                  placeholder="Office location (optional)"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowInviteDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleInviteStaff} disabled={loading}>
                  {loading ? "Sending..." : "Send Invitation"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Staff Members ({filteredStaff.length})</CardTitle>
              <CardDescription>View and manage all staff accounts</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredStaff.map((staff) => (
              <div
                key={staff.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold">{staff.full_name}</h4>
                      {editingRole === staff.id ? (
                        <div className="flex items-center gap-2">
                          <Select 
                            value={newRole || staff.role} 
                            onValueChange={setNewRole}
                          >
                            <SelectTrigger className="w-[180px] h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="counselor">Counselor</SelectItem>
                              <SelectItem value="finance_manager">Finance Manager</SelectItem>
                              <SelectItem value="manager">Manager</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            onClick={() => handleUpdateRole(
                              staff.id, 
                              staff.role, 
                              (newRole || staff.role) as "admin" | "counselor" | "finance_manager" | "manager"
                            )}
                            disabled={loading}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingRole(null);
                              setNewRole("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Badge className={getRoleBadgeColor(staff.role)}>
                            {staff.role.replace("_", " ").toUpperCase()}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingRole(staff.id);
                              setNewRole(staff.role);
                            }}
                            className="h-6 px-2 text-xs"
                          >
                            <Shield className="h-3 w-3 mr-1" />
                            Change Role
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {staff.email}
                      </span>
                      {staff.office_location && (
                        <span>{staff.office_location}</span>
                      )}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setSelectedStaff(staff);
                    setDeleteDialogOpen(true);
                  }}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {filteredStaff.length === 0 && (
              <div className="text-center py-12">
                <UserCog className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No staff members found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Staff Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {selectedStaff?.full_name}? This action cannot be undone. 
              The user will lose access to the system immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStaff}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {loading ? "Removing..." : "Remove Staff"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};