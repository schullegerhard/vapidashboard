import React, { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { 
  BarChart3, 
  Activity, 
  Phone, 
  ChevronRight 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DashboardLayoutProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const DashboardLayout = ({ isCollapsed, onToggle }: DashboardLayoutProps) => {
  const location = useLocation();

  const dashboardMenuItems = [
    {
      name: 'Overview',
      icon: BarChart3,
      path: '/dashboards/overview'
    },
    {
      name: 'Metrics',
      icon: Activity,
      path: '/dashboards/metrics'
    },
    {
      name: 'Call Logs',
      icon: Phone,
      path: '/dashboards/call-logs'
    }
  ];

  return (
    <div className="flex h-full">
      {/* Dashboard Sidebar */}
      <div className={cn(
        "bg-sidebar text-sidebar-foreground flex flex-col transition-all duration-300 relative group border-r border-sidebar-border",
        isCollapsed ? "w-6" : "w-48"
      )}>
        {/* Chevron toggle button */}
        <div className={cn(
          "absolute top-1/2 -translate-y-1/2 z-10 transition-opacity duration-200",
          isCollapsed ? "left-1 opacity-0 group-hover:opacity-100" : "-right-3 opacity-100"
        )}>
          <button 
            onClick={onToggle}
            className={cn(
              "p-1 bg-sidebar border border-sidebar-border rounded-full hover:bg-sidebar-accent transition-colors",
              isCollapsed ? "shadow-lg" : "shadow-sm"
            )}
          >
            <ChevronRight className={cn(
              "h-4 w-4 text-sidebar-foreground/60 transition-transform duration-200",
              isCollapsed ? "rotate-0" : "rotate-180"
            )} />
          </button>
        </div>

        {/* Dashboard Navigation - hidden when collapsed */}
        {!isCollapsed && (
          <>
            <div className="p-4 border-b border-sidebar-border">
              <h2 className="text-lg font-semibold text-sidebar-foreground">Dashboard</h2>
           
            </div>
            
            <nav className="flex-1 p-4">
              <ul className="space-y-1">
                {dashboardMenuItems.map(item => (
                  <li key={item.name}>
                    <NavLink 
                      to={item.path}
                      className={({ isActive }) => cn(
                        "flex items-center space-x-2 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors",
                        isActive && "bg-sidebar-accent text-sidebar-accent-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4 flex-shrink-0" />
                      <span className="text-sm">{item.name}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}
      </div>

      {/* Dashboard Content */}
      <div className="flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
};

export default DashboardLayout; 