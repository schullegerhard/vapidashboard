import { NavLink, useLocation } from 'react-router-dom';
import { BarChart3, Database, Bot, Phone, TrendingUp, Eye, ChevronDown, Puzzle, LogOut, User } from 'lucide-react';
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter, useSidebar } from '@/components/ui/sidebar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';

const navigationItems = [{
  title: 'Assistants',
  url: '/assistants',
  icon: Bot
}, {
  title: 'Knowledge',
  url: '/knowledge',
  icon: Database
}, {
  title: 'Integrations',
  url: '/integrations',
  icon: Puzzle
}];

const dashboardItems = [{
  title: 'Overview',
  url: '/dashboard/overview',
  icon: Eye
}, {
  title: 'Metrics',
  url: '/dashboard/metrics',
  icon: TrendingUp
}, {
  title: 'Call Logs',
  url: '/dashboard/call-logs',
  icon: Phone
}];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  const { signOut, user } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <Sidebar className={`h-full flex flex-col ${state === 'collapsed' ? 'w-14' : 'w-52'}`}>
      {/* SCREEN Header */}
      <div className="px-3 py-4 border-b">
        {state === 'collapsed' ? (
          <div className="w-8 h-6 bg-foreground rounded-sm mx-auto"></div>
        ) : (
          <h2 className="text-lg font-semibold text-foreground">SCREEN</h2>
        )}
      </div>

      <SidebarContent className="flex-1 overflow-hidden">
        {/* Main Navigation */}
        <SidebarGroup className="pt-5">
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Dashboard Dropdown */}
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton className={`flex items-center ${state === 'collapsed' ? 'justify-center px-2 py-3' : 'gap-3 px-3 py-2'} rounded-lg transition-colors text-black ${currentPath.startsWith('/dashboard') ? 'bg-black/5' : 'hover:bg-gray-100'} w-full`}>
                      <BarChart3 className="h-4 w-4 flex-shrink-0" />
                      {state !== 'collapsed' && (
                        <>
                          <span className="text-sm flex-1 text-left">Dashboard</span>
                          <ChevronDown className="h-4 w-4 flex-shrink-0" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent 
                    className="w-48 bg-white shadow-lg border border-gray-200 rounded-lg z-50" 
                    align="start"
                    side={state === 'collapsed' ? 'right' : 'bottom'}
                  >
                    {dashboardItems.map(item => (
                      <DropdownMenuItem key={item.title} asChild>
                        <NavLink 
                          to={item.url} 
                          className="flex items-center gap-3 px-3 py-2 text-sm text-black hover:bg-gray-100 cursor-pointer w-full rounded-sm"
                        >
                          <item.icon className="h-4 w-4 flex-shrink-0" />
                          <span>{item.title}</span>
                        </NavLink>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>

              {/* Other Navigation Items */}
              {navigationItems.map(item => {
                const isItemActive = currentPath === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink to={item.url} className={`flex items-center ${state === 'collapsed' ? 'justify-center px-2 py-3' : 'gap-3 px-3 py-2'} rounded-lg transition-colors text-black ${isItemActive ? 'bg-black/5' : 'hover:bg-gray-100'}`}>
                        <item.icon className="h-4 w-4 flex-shrink-0" />
                        {state !== 'collapsed' && <span className="text-sm">{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Profile Section */}
      <SidebarFooter className="mt-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className={`flex items-center ${state === 'collapsed' ? 'justify-center px-2 py-3' : 'justify-between px-3 py-2'} hover:bg-gray-100 rounded-lg`}>
              <NavLink to="/settings" className={`flex items-center ${state === 'collapsed' ? 'justify-center' : 'gap-3'} ${currentPath === '/settings' ? 'text-black' : 'text-black'}`}>
                <User className="h-5 w-5 flex-shrink-0" />
                {state !== 'collapsed' && <span className="text-sm">Profile</span>}
              </NavLink>
              {state !== 'collapsed' && user && (
                <button 
                  onClick={handleSignOut} 
                  className="p-1 hover:bg-red-50 rounded text-red-600 hover:text-red-700 transition-colors"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              )}
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
