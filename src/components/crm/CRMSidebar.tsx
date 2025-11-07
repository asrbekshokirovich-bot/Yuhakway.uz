import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  CheckSquare, 
  Phone, 
  MessageSquare,
  DollarSign,
  BarChart3,
  Settings,
  LogOut,
  School,
  Package,
  Calendar,
  Video,
  PhoneCall
} from "lucide-react";
import { cn } from "@/lib/utils";
import logoYuhakway from "@/assets/logo-yuhakway.png";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useTranslation } from 'react-i18next';

interface CRMSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onSignOut: () => void;
  isAdmin?: boolean;
  isFinanceManager?: boolean;
}

export const CRMSidebar = ({ 
  activeTab, 
  onTabChange, 
  onSignOut,
  isAdmin,
  isFinanceManager 
}: CRMSidebarProps) => {
  const { open } = useSidebar();
  const { t } = useTranslation();
  
  const menuItems = [
    { id: "overview", label: t('crm.overview'), icon: LayoutDashboard, show: true },
    { id: "calendar", label: t('crm.calendar'), icon: Calendar, show: true },
    { id: "students", label: t('crm.students'), icon: Users, show: true },
    { id: "universities", label: t('crm.universities.title'), icon: School, show: true },
    { id: "applications", label: t('crm.applications.title'), icon: FileText, show: true },
    { id: "tasks", label: t('crm.tasks.title'), icon: CheckSquare, show: true },
    { id: "videocalls", label: "Video & Audio Calls", icon: PhoneCall, show: true },
    { id: "communications", label: t('crm.messages'), icon: MessageSquare, show: true },
    { id: "calls", label: t('crm.calls.title'), icon: Phone, show: true },
    { id: "delivery", label: t('crm.delivery'), icon: Package, show: true },
    { id: "videos", label: "Homepage", icon: Video, show: isAdmin },
    { id: "finance", label: t('crm.finance'), icon: DollarSign, show: isAdmin || isFinanceManager },
    { id: "analytics", label: t('crm.analytics'), icon: BarChart3, show: true },
    { id: "staff", label: t('crm.staff'), icon: Users, show: isAdmin },
    { id: "settings", label: t('crm.settings'), icon: Settings, show: true },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 border-b border-sidebar-border flex items-center px-6">
        {open && (
          <img src={logoYuhakway} alt="Yuhakway" className="h-10 w-auto brightness-0 invert" />
        )}
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        <SidebarMenu className="space-y-1">
          {menuItems.map((item) => {
            if (!item.show) return null;
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                    isActive 
                      ? "bg-sidebar-accent text-sidebar-primary-foreground shadow-sm" 
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}
                  tooltip={!open ? item.label : undefined}
                >
                  <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-sidebar-primary")} />
                  {open && <span>{item.label}</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-sidebar-border">
        <SidebarMenu className="space-y-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={onSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-destructive/90 hover:bg-destructive/10 transition-all"
              tooltip={!open ? t('dashboard.signOut') : undefined}
            >
              <LogOut className="h-5 w-5 flex-shrink-0" />
              {open && <span>{t('dashboard.signOut')}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
