import { NavLink, useLocation } from 'react-router-dom';
import { BarChart3, Database, User, Bot, PhoneOutgoing, Phone, TrendingUp, Eye, ChevronDown, Puzzle, LogOut, Key, Building2 } from 'lucide-react';
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter, useSidebar } from '@/components/ui/sidebar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useVapiApiKeys } from '@/hooks/useVapiApiKey';
import { useUserApiAccess } from '@/hooks/useUserApiKeys';
import { useProfile } from '@/hooks/useProfile';
import { createContext, useContext, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { vapiAssistantService } from '@/services/vapiassistance/vapiAssistantService';

// Context for active API key
interface ApiKeyContextType {
  activeApiKey: any | null;
  setActiveApiKey: (apiKey: any | null) => void;
  userApiKeys: any[];
  grantedApiKeys: any[];
}

const ApiKeyContext = createContext<ApiKeyContextType | undefined>(undefined);

export const useApiKeyContext = () => {
  const context = useContext(ApiKeyContext);
  if (!context) {
    throw new Error('useApiKeyContext must be used within an ApiKeyProvider');
  }
  return context;
};

// Hook to get API keys granted to the current user with actual API key values
// For admin users, this returns all API keys in the system
function useGrantedApiKeys() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  
  return useQuery({
    queryKey: ['grantedApiKeys', user?.id, profile?.is_admin],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const isAdmin = profile?.is_admin || false;
      
      if (isAdmin) {
        // For admin users, fetch all API keys and check which one is currently active
        console.log('Fetching all API keys for admin user:', user.id);
        
        // First get all API keys (ordered by organization name for consistency)
        const { data: allApiKeys, error: apiKeysError } = await supabase
          .from('vapi_api_keys')
          .select('*')
          .order('organization_name', { ascending: true });
        
        if (apiKeysError) {
          console.error('Error fetching all API keys for admin:', apiKeysError);
          return [];
        }
        
        // Then get the currently active API key for this admin user
        const { data: activeApiKeyData, error: activeError } = await supabase
          .from('user_api_access')
          .select('api_key_id')
          .eq('granted_to_user_id', user.id)
          .eq('active', true)
          .maybeSingle();
        
        if (activeError) {
          console.error('Error fetching active API key for admin:', activeError);
        }
        
        const activeApiKeyId = activeApiKeyData?.api_key_id;
        console.log('Currently active API key ID for admin:', activeApiKeyId);
        
        // Transform to match the expected format
        const transformed = allApiKeys?.map(apiKey => ({
          id: `admin_${apiKey.id}`, // Use a different ID format to distinguish from granted access
          api_key_id: apiKey.id,
          api_key: apiKey.api_key,
          organization_name: apiKey.organization_name,
          created_at: apiKey.created_at,
          active: apiKey.id === activeApiKeyId // Only the previously selected API key is active
        })) || [];
        
        console.log('Transformed all API keys for admin:', transformed);
        console.log('Admin has access to', transformed.length, 'organizations');
        console.log('Organizations available:', transformed.map(k => k.organization_name));
        console.log('Active API key:', transformed.find(k => k.active)?.organization_name || 'None');
        console.log('First organization in list:', transformed[0]?.organization_name);
        return transformed;
      } else {
        // For regular users, fetch granted API keys
        console.log('Fetching granted API keys for user:', user.id);
        const { data, error } = await supabase
          .from('user_api_access')
          .select('*')
          .eq('granted_to_user_id', user.id)
          .order('created_at', { ascending: false });
        
        if (error) {
          console.error('Error fetching granted API keys:', error);
          return [];
        }
        
        console.log('Raw granted API keys data:', data);
        
        // Transform to match the expected format with API key details
        const transformed = data?.map(access => ({
          id: access.id,
          api_key_id: access.api_key_id,
          api_key: access.api_key,
          organization_name: access.organization_name,
          created_at: access.created_at,
          active: access.active
        })) || [];
        
        console.log('Transformed granted API keys:', transformed);
        return transformed;
      }
    },
    enabled: !!user?.id,
    refetchInterval: 2000, // Refetch every 2 seconds to pick up changes
  });
}

export const ApiKeyProvider = ({ children }: { children: React.ReactNode }) => {
  const [activeApiKey, setActiveApiKey] = useState<any | null>(null);
  const { data: apiKeys } = useVapiApiKeys();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: grantedApiKeys } = useGrantedApiKeys();

  // Get user's own API keys
  const userApiKeys = apiKeys?.filter(key => key.user_id === user?.id) || [];
  
  // Check if user is admin
  const isAdmin = profile?.is_admin || false;

  // Debug logging
  useEffect(() => {
    console.log('=== ApiKeyProvider Debug ===');
    console.log('userId:', user?.id);
    console.log('isAdmin:', isAdmin);
    console.log('userApiKeys:', userApiKeys);
    console.log('grantedApiKeys:', grantedApiKeys);
    console.log('activeApiKey:', activeApiKey);
    console.log('==============================');
  }, [user?.id, isAdmin, userApiKeys, grantedApiKeys, activeApiKey]);

  // Auto-apply API key when granted access changes
  useEffect(() => {
    if (!activeApiKey) {
      if (isAdmin) {
        // For admin users, check for previously selected API key first
        if (grantedApiKeys && grantedApiKeys.length > 0) {
          // Priority 1: Find previously active API key (admin's last selection)
          const previouslyActiveKey = grantedApiKeys.find(key => key.active);
          console.log('Looking for previously active key among:', grantedApiKeys.map(k => ({name: k.organization_name, active: k.active})));
          if (previouslyActiveKey) {
            console.log('Restoring admin\'s previously selected API key:', previouslyActiveKey.organization_name);
            setActiveApiKey(previouslyActiveKey);
            return;
          }
          
          // Priority 2: If no previously active key, select first available and mark it as active
          console.log('No previous selection found, setting first API key as active for admin:', grantedApiKeys[0].organization_name);
          const firstKey = grantedApiKeys[0];
          setActiveApiKey(firstKey);
          
          // Note: We'll let the handleSetActiveApiKey function handle the database persistence
          // when the user explicitly selects an organization. This avoids React state conflicts.
          return;
        }
      } else {
        // For regular users, follow the normal priority
        // Priority 1: Find active API key from granted keys
        const activeGrantedKey = grantedApiKeys?.find(key => key.active);
        if (activeGrantedKey) {
          console.log('Setting active granted API key:', activeGrantedKey);
          setActiveApiKey(activeGrantedKey);
          return;
        }
        
        // Priority 2: Any granted API keys
        if (grantedApiKeys && grantedApiKeys.length > 0) {
          console.log('Setting first granted API key as active:', grantedApiKeys[0]);
          setActiveApiKey(grantedApiKeys[0]);
          return;
        }
        
        // Priority 3: User's own API keys
        if (userApiKeys.length > 0) {
          console.log('Setting user API key as active:', userApiKeys[0]);
          setActiveApiKey(userApiKeys[0]);
        }
      }
    }
  }, [grantedApiKeys, userApiKeys, activeApiKey, isAdmin]);

  // For admin: continuously align local active key with DB's active key on every refetch
  useEffect(() => {
    if (!isAdmin) return;
    if (!grantedApiKeys || grantedApiKeys.length === 0) return;
    const dbActive = grantedApiKeys.find(k => k.active);
    // If DB has an active key and it differs from our local state, sync it
    if (dbActive && (!activeApiKey || activeApiKey.api_key_id !== dbActive.api_key_id)) {
      console.log('Syncing admin active org from DB to local state:', dbActive.organization_name);
      setActiveApiKey(dbActive);
    }
  }, [isAdmin, grantedApiKeys, activeApiKey]);

  return (
    <ApiKeyContext.Provider value={{
      activeApiKey,
      setActiveApiKey,
      userApiKeys,
      grantedApiKeys: grantedApiKeys || []
    }}>
      {children}
    </ApiKeyContext.Provider>
  );
};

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
  const { data: profile } = useProfile();
  const { activeApiKey, setActiveApiKey, userApiKeys, grantedApiKeys } = useApiKeyContext();
  
  // Check if user is admin
  const isAdmin = profile?.is_admin || false;

  const handleSetActiveApiKey = async (key: any) => {
    console.log('=== Setting Active API Key ===');
    console.log('Selected key:', key);
    console.log('Key ID:', key.id);
    console.log('Key ID type:', typeof key.id);
    console.log('User ID:', user?.id);
    console.log('Is Admin:', isAdmin);
    
    if (!user?.id) {
      console.error('No user logged in');
      return;
    }
    
    // Check if this is an admin-selected key (has admin_ prefix)
    const isAdminSelectedKey = isAdmin && key.id?.toString().startsWith('admin_');
    console.log('Is Admin Selected Key:', isAdminSelectedKey);
    
    // For user-owned API keys, we need to create/update a record in user_api_access
    const isUserOwnedKey = userApiKeys.find(k => k.id === key.id);
    console.log('Is User Owned Key:', isUserOwnedKey);
    
    if (isAdminSelectedKey) {
      console.log('Handling admin-selected API key');
      try {
        // First, set all existing records for this user to inactive
        console.log('Setting all API keys to inactive for admin user:', user.id);
        const { error: deactivateError } = await supabase
          .from('user_api_access')
          .update({ active: false })
          .eq('granted_to_user_id', user.id);
        
        if (deactivateError) {
          console.error('Error deactivating existing keys:', deactivateError);
        }
        
        // Check if record already exists for this API key
        console.log('Checking for existing record for admin-selected API key');
        const { data: existingRecord, error: selectError } = await supabase
          .from('user_api_access')
          .select('*')
          .eq('api_key_id', key.api_key_id)
          .eq('granted_to_user_id', user.id)
          .maybeSingle();
        
        if (selectError) {
          console.error('Error checking for existing record:', selectError);
          return;
        }
        
        if (existingRecord) {
          // Update existing record to active
          console.log('Updating existing admin record to active:', existingRecord.id);
          const { error: updateError } = await supabase
            .from('user_api_access')
            .update({ active: true })
            .eq('id', existingRecord.id);
          
          if (updateError) {
            console.error('Error updating existing admin record:', updateError);
            return;
          }
        } else {
          // Create new record for admin-selected API key
          console.log('Creating new record for admin-selected API key');
          const { error: insertError } = await supabase
            .from('user_api_access')
            .insert({
              api_key_id: key.api_key_id, // Use the original API key ID
              api_key: key.api_key,
              organization_name: key.organization_name,
              granted_to_user_id: user.id,
              granted_by_user_id: user.id, // Admin grants to themselves
              active: true
            });
          
          if (insertError) {
            console.error('Error inserting admin-selected API key record:', insertError);
            console.error('Insert error details:', insertError.message, insertError.code);
            return;
          }
        }
        
        console.log('Admin-selected API key activated successfully');
        console.log('Database record created for admin API key selection');
      } catch (error) {
        console.error('Error handling admin-selected API key:', error);
        return;
      }
    } else if (isUserOwnedKey) {
      console.log('Handling user-owned API key');
      try {
        // First, set all existing records for this user to inactive
        console.log('Setting all API keys to inactive for user:', user.id);
        const { error: deactivateError } = await supabase
          .from('user_api_access')
          .update({ active: false })
          .eq('granted_to_user_id', user.id);
        
        if (deactivateError) {
          console.error('Error deactivating existing keys:', deactivateError);
        }
        
        // Check if a record exists for this API key
        console.log('Checking for existing record for API key:', key.id);
        const { data: existingRecord, error: selectError } = await supabase
          .from('user_api_access')
          .select('*')
          .eq('api_key_id', key.id)
          .eq('granted_to_user_id', user.id)
          .maybeSingle();
        
        if (selectError) {
          console.error('Error checking for existing record:', selectError);
        }
        
        if (existingRecord) {
          // Update existing record
          console.log('Updating existing record:', existingRecord.id);
          const { error: updateError } = await supabase
            .from('user_api_access')
            .update({ active: true })
            .eq('id', existingRecord.id);
          
          if (updateError) {
            console.error('Error updating existing record:', updateError);
            return;
          }
        } else {
          // Create new record
          console.log('Creating new record for API key');
          const { error: insertError } = await supabase
            .from('user_api_access')
            .insert({
              api_key_id: key.id,
              api_key: key.api_key,
              organization_name: key.organization_name,
              granted_to_user_id: user.id,
              granted_by_user_id: user.id,
              active: true
            });
          
          if (insertError) {
            console.error('Error inserting new record:', insertError);
            return;
          }
        }
        
        console.log('User-owned API key activated successfully');
      } catch (error) {
        console.error('Error handling user-owned API key:', error);
        return;
      }
    } else {
      console.log('Handling granted API key');
      // For granted keys, just update the active status
      try {
        // First, set all other records for this user to inactive
        console.log('Setting all granted API keys to inactive for user:', user.id);
        const { error: deactivateError } = await supabase
          .from('user_api_access')
          .update({ active: false })
          .eq('granted_to_user_id', user.id);
        
        if (deactivateError) {
          console.error('Error deactivating granted keys:', deactivateError);
        }
        
        // Then set this one to active
        console.log('Setting granted API key to active:', key.id);
        const { error: activateError } = await supabase
          .from('user_api_access')
          .update({ active: true })
          .eq('id', key.id);
        
        if (activateError) {
          console.error('Error activating granted key:', activateError);
          return;
        }
        
        console.log('Granted API key activated successfully');
      } catch (error) {
        console.error('Error handling granted API key:', error);
        return;
      }
    }
    
    // Update local state
    console.log('Updating local state with selected key:', key);
    setActiveApiKey(key);
    console.log('Active API key set to:', key.organization_name);
    console.log('Local state updated successfully');

    // Reset cached API keys in services so new selection is used immediately
    try {
      vapiAssistantService.resetApiKey();
      console.log('Assistant service API key cache reset');
    } catch (e) {
      console.warn('Could not reset assistant service API key cache:', e);
    }

    console.log('=== API Key Selection Complete ===');
    
    // Refresh the page to ensure all components use the new API key
    window.location.reload();
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const allAvailableKeys = isAdmin ? grantedApiKeys : [...userApiKeys, ...grantedApiKeys];
  
  // Debug logging for admin selection (only when needed)
  if (isAdmin && grantedApiKeys && grantedApiKeys.length > 0) {
    console.log('Admin has access to', grantedApiKeys.length, 'organizations');
  }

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
      
      {/* Organization Selector */}
      {allAvailableKeys.length > 0 && (
        <div className="px-3 py-3 bg-gradient-to-r from-gray-50/50 to-gray-100/50">
          {state === 'collapsed' ? (
            <div className="w-8 h-8 bg-gray-100 rounded-lg mx-auto flex items-center justify-center shadow-sm hover:shadow-md transition-all duration-200">
              <Building2 className="h-4 w-4 text-gray-700" />
            </div>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-full flex items-center gap-3 p-3 rounded-xl bg-white hover:bg-gray-50 transition-all duration-200 border border-gray-200/50 hover:border-gray-300/50 shadow-sm hover:shadow-md group">
                  <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-gray-200 transition-colors">
                    <Building2 className="h-4 w-4 text-gray-700" />
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="text-sm font-semibold text-gray-900 truncate">
                      {activeApiKey?.organization_name || 'Select Organization'}
                    </div>
                    <div className="text-xs text-gray-500 font-medium">
                      {isAdmin ? 'Admin Access' : (userApiKeys.find(k => k.id === activeApiKey?.id) ? 'Owner' : 'Granted Access')}
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72 bg-white border border-gray-200 shadow-xl rounded-xl z-50 p-2" align="start" side="top">
                {!isAdmin && userApiKeys.length > 0 && (
                  <>
                    <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 rounded-lg mb-2">
                      Your Organizations
                    </div>
                    {userApiKeys.map((key) => (
                       <DropdownMenuItem
                        key={key.id}
                        onClick={() => handleSetActiveApiKey(key)}
                        className="flex items-center gap-3 p-3 cursor-pointer rounded-lg hover:bg-gray-50 transition-all duration-150 group mb-1"
                      >
                        <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-gray-200 transition-colors">
                          <Building2 className="h-4 w-4 text-gray-700" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-gray-900">
                            {key.organization_name || 'Organization'}
                          </div>
                          <div className="text-xs text-gray-500">
                            Owner • {new Date(key.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                        </div>
                        {activeApiKey?.id === key.id && (
                          <Badge variant="default" className="text-xs bg-green-100 text-green-700 hover:bg-green-100 border-green-200">Active</Badge>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
                
                {grantedApiKeys.length > 0 && (
                  <>
                    {!isAdmin && userApiKeys.length > 0 && <div className="h-px bg-gray-200 my-3" />}
                    <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 rounded-lg mb-2">
                      {isAdmin ? 'All Organizations' : 'Granted Access'}
                    </div>
                    {grantedApiKeys.map((key) => (
                       <DropdownMenuItem
                        key={key.id}
                        onClick={() => handleSetActiveApiKey(key)}
                        className="flex items-center gap-3 p-3 cursor-pointer rounded-lg hover:bg-gray-50 transition-all duration-150 group mb-1"
                      >
                        <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-gray-200 transition-colors">
                          <Key className="h-4 w-4 text-gray-700" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-gray-900">
                            {key.organization_name || 'Organization'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {isAdmin ? 'Available' : 'Granted'} • {new Date(key.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                        </div>
                        {(() => {
                          const isActive = activeApiKey?.id === key.id || 
                            (isAdmin && activeApiKey?.api_key_id === key.api_key_id);
                          return isActive;
                        })() && (
                          <Badge variant="default" className="text-xs bg-green-100 text-green-700 hover:bg-green-100 border-green-200">Current</Badge>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {/* Profile Section */}
      <SidebarFooter className="mt-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className={`flex items-center ${state === 'collapsed' ? 'justify-center px-2 py-3' : 'justify-between px-3 py-2'} hover:bg-gray-100 rounded-lg`}>
              <NavLink to="/settings" className={`flex items-center ${state === 'collapsed' ? 'justify-center' : 'gap-3'} ${currentPath === '/settings' ? 'text-black' : 'text-black'}`}>
                <User className="h-5 w-5 flex-shrink-0" />
                {state !== 'collapsed' && <span className="text-sm">Profile</span>}
              </NavLink>
              {state !== 'collapsed' && (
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
