import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Key, Loader2, Users, CheckCircle, Lock, X, ChevronDown, Plus, Mail, UserPlus, Search } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useVapiApiKeys } from '@/hooks/useVapiApiKey';
import { useVapiOrganization } from '@/hooks/useVapiOrganization';
import { useProfile } from '@/hooks/useProfile';
import { useAllUsers } from '@/hooks/useAllUsers';
import { useUserApiAccess, useGrantApiKeyAccess, useRevokeApiKeyAccess } from '@/hooks/useUserApiKeys';
import { supabase } from '@/integrations/supabase/client';
import { useState, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

export function OrganizationSection() {
  const { data: apiKeys, isLoading } = useVapiApiKeys();
  const { data: organization, isLoading: isLoadingOrganization } = useVapiOrganization();
  const { data: profile } = useProfile();
  const { data: allUsers, isLoading: isLoadingUsers } = useAllUsers();
  const { data: grantedAccess, isLoading: isLoadingAccess } = useUserApiAccess();
  const grantAccess = useGrantApiKeyAccess();
  const revokeAccess = useRevokeApiKeyAccess();
  const emailOrgName = profile?.email ? `${profile.email}'s Org` : undefined;
  const queryClient = useQueryClient();
  
  // State for invite user dialog
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [expandedOrgs, setExpandedOrgs] = useState<Set<string>>(new Set());
  
  // Check if current user is admin
  const isAdmin = profile?.is_admin || false;

  const handleGrantAccess = async (apiKeyId: string, userId: string) => {
    if (!isAdmin) {
      return; // Only admins can grant access
    }
    
    try {
      // Grant access first
      grantAccess.mutate({ apiKeyId, grantToUserId: userId });
      
      // Find the user details
      const user = allUsers?.find(u => u.user_id === userId);
      if (!user) return;
      
      // Find the API key to get organization details
      const apiKey = apiKeys?.find(key => key.id === apiKeyId);
      if (!apiKey) return;
      
      // Fetch assistants for this organization
      try {
        const response = await fetch('https://api.vapi.ai/assistant', {
          headers: {
            'Authorization': `Bearer ${apiKey.api_key}`,
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const assistants = await response.json();
          
          // Save to organization_user_access table for each assistant
          for (const assistant of assistants) {
            await supabase
              .from('organization_user_access')
              .insert({
                user_id: userId,
                email: user.email || '',
                organization_id: apiKey.organization_id || '',
                assistant_id: assistant.id,
                assistant_name: assistant.name
              });
          }
        }
      } catch (error) {
        console.error('Error fetching assistants:', error);
      }
    } catch (error) {
      console.error('Error granting access:', error);
    }
  };

  const handleRevokeAccess = (apiKeyId: string, userId: string) => {
    if (!isAdmin) {
      return; // Only admins can revoke access
    }
    revokeAccess.mutate({ apiKeyId, revokeFromUserId: userId });
  };

  const handleInviteUser = async () => {
    if (!inviteEmail.trim()) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (!isAdmin) {
      toast.error('Only administrators can invite users');
      return;
    }

    setIsInviting(true);
    try {
      const { error } = await supabase.functions.invoke('invite-user', {
        body: {
          email: inviteEmail,
          redirectTo: `${window.location.origin}/`
        },
      });

      if (error) {
        toast.error(`Failed to invite user: ${error.message}`);
      } else {
        toast.success(`Invitation sent to ${inviteEmail}`);
        setInviteEmail('');
        setIsInviteDialogOpen(false);
      }
    } catch (error) {
      toast.error('An unexpected error occurred while sending the invitation');
    } finally {
      setIsInviting(false);
    }
  };

  const toggleOrgExpanded = (orgId: string) => {
    const newExpanded = new Set(expandedOrgs);
    if (newExpanded.has(orgId)) {
      newExpanded.delete(orgId);
    } else {
      newExpanded.add(orgId);
    }
    setExpandedOrgs(newExpanded);
  };

  // Set up real-time subscriptions for automatic updates
  useEffect(() => {
    const channels = [
      // Listen to API keys changes
      supabase
        .channel('vapi-api-keys-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'vapi_api_keys'
          },
          () => {
            queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
          }
        )
        .subscribe(),

      // Listen to user API access changes
      supabase
        .channel('user-api-access-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'user_api_access'
          },
          () => {
            queryClient.invalidateQueries({ queryKey: ['userApiAccess'] });
          }
        )
        .subscribe(),

      // Listen to profiles changes (for user updates)
      supabase
        .channel('profiles-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'profiles'
          },
          () => {
            queryClient.invalidateQueries({ queryKey: ['allUsers'] });
          }
        )
        .subscribe()
    ];

    return () => {
      channels.forEach(channel => supabase.removeChannel(channel));
    };
  }, [queryClient]);

  // Group users by organization
  const organizationsWithUsers = useMemo(() => {
    if (!apiKeys || !allUsers || !grantedAccess) return [];

    const orgMap = new Map<string, {
      organizationId: string;
      organizationName: string;
      users: any[];
    }>();

    // First, add organizations from API keys
    apiKeys.forEach(key => {
      const orgId = key.organization_id || 'unknown';
      const orgName = key.organization_name || `Organization ${orgId.slice(0, 8)}`;
      
      if (!orgMap.has(orgId)) {
        orgMap.set(orgId, {
          organizationId: orgId,
          organizationName: orgName,
          users: []
        });
      }

      // Add the key owner to this organization
      const keyOwner = allUsers.find(user => user.user_id === key.user_id);
      if (keyOwner) {
        const org = orgMap.get(orgId)!;
        if (!org.users.find(u => u.user_id === keyOwner.user_id)) {
          org.users.push(keyOwner);
        }
      }
    });

    // Add users who have been granted access to API keys
    Object.entries(grantedAccess).forEach(([userId, keyIds]) => {
      const user = allUsers.find(u => u.user_id === userId);
      if (!user) return;

      keyIds.forEach(keyId => {
        const key = apiKeys.find(k => k.id === keyId);
        if (!key) return;

        const orgId = key.organization_id || 'unknown';
        const orgName = key.organization_name || `Organization ${orgId.slice(0, 8)}`;
        
        if (!orgMap.has(orgId)) {
          orgMap.set(orgId, {
            organizationId: orgId,
            organizationName: orgName,
            users: []
          });
        }

        const org = orgMap.get(orgId)!;
        if (!org.users.find(u => u.user_id === user.user_id)) {
          org.users.push(user);
        }
      });
    });

    return Array.from(orgMap.values());
  }, [apiKeys, allUsers, grantedAccess]);

  return (
    <div className="space-y-6 p-6 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Building2 className="h-6 w-6" />
            Organizations
          </h1>
          <p className="text-muted-foreground mt-1">
            {isAdmin 
              ? "Manage organizations and their users (Admin View)" 
              : "View organizations and their members"
            }
          </p>
        </div>
            {isAdmin && (
              <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Send Invitation
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Invite a new user</DialogTitle>
                    <DialogDescription>
                      Enter the email address of the user you want to invite to your organization.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">User email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="user@example.com"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleInviteUser();
                          }
                        }}
                      />
                    </div>
                    <Button 
                      onClick={handleInviteUser} 
                      disabled={isInviting || !inviteEmail.trim()}
                      className="w-full"
                    >
                      {isInviting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sending invitation...
                        </>
                      ) : (
                        'Invite user'
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
      </div>
          {!isAdmin && (
            <div className="mb-4 p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                <Lock className="h-4 w-4 inline mr-1" />
                Only administrators can grant API key access to users.
              </p>
            </div>
          )}
          
          {isLoadingUsers || isLoading || isLoadingAccess ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading organizations...</span>
            </div>
          ) : organizationsWithUsers.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">
                  Total Organizations: {organizationsWithUsers.length}
                </p>
              </div>
              
              {organizationsWithUsers.map((org) => (
                <OrganizationCard 
                  key={org.organizationId} 
                  organization={org}
                  apiKeys={apiKeys || []}
                  allUsers={allUsers || []}
                  grantedAccess={grantedAccess || {}}
                  onGrantAccess={handleGrantAccess}
                  onRevokeAccess={handleRevokeAccess}
                  currentUserId={profile?.user_id}
                  canGrantAccess={isAdmin}
                  isExpanded={expandedOrgs.has(org.organizationId)}
                  onToggleExpanded={() => toggleOrgExpanded(org.organizationId)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center p-8 text-muted-foreground">
              <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No organizations found</p>
            </div>
          )}
        </div>
    );
}

interface OrganizationCardProps {
  organization: {
    organizationId: string;
    organizationName: string;
    users: any[];
  };
  apiKeys: any[];
  allUsers: any[];
  grantedAccess: Record<string, string[]>;
  onGrantAccess: (apiKeyId: string, userId: string) => void;
  onRevokeAccess: (apiKeyId: string, userId: string) => void;
  currentUserId?: string;
  canGrantAccess: boolean;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

function OrganizationCard({ 
  organization, 
  apiKeys, 
  allUsers,
  grantedAccess, 
  onGrantAccess, 
  onRevokeAccess, 
  currentUserId, 
  canGrantAccess,
  isExpanded,
  onToggleExpanded
}: OrganizationCardProps) {
  const orgApiKeys = apiKeys.filter(key => key.organization_id === organization.organizationId);

  
  return (
    <>
      <div className="border rounded-lg">
        <Collapsible open={isExpanded} onOpenChange={onToggleExpanded}>
          <div className="flex items-center justify-between p-4 hover:bg-muted/50">
            <CollapsibleTrigger asChild>
              <div className="flex items-center gap-3 cursor-pointer flex-1">
                <Building2 className="h-8 w-8 text-muted-foreground" />
                <div>
                  <h3 className="font-semibold">{organization.organizationName}</h3>
                  <p className="text-sm text-muted-foreground">
                    ID: {organization.organizationId}
                  </p>
                </div>
              </div>
            </CollapsibleTrigger>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{organization.users.length} Users</Badge>
              {canGrantAccess && (
                <AddUserDropdown 
                  organization={organization}
                  apiKeys={orgApiKeys}
                  allUsers={allUsers || []}
                  grantedAccess={grantedAccess || {}}
                  onGrantAccess={onGrantAccess}
                />
              )}
              <CollapsibleTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0 hover:bg-muted transition-colors"
                  title={isExpanded ? "Collapse organization" : "Expand organization"}
                >
                  <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
            </div>
          </div>
        
        <CollapsibleContent>
          <div className="px-4 pb-4 space-y-3">
            {organization.users.filter(user => !user.is_admin).length > 0 ? (
              organization.users.filter(user => !user.is_admin).map((user) => (
                <UserApiKeyCard 
                  key={user.user_id} 
                  user={user} 
                  apiKeys={orgApiKeys}
                  grantedAccess={grantedAccess}
                  onGrantAccess={onGrantAccess}
                  onRevokeAccess={onRevokeAccess}
                  isCurrentUser={user.user_id === currentUserId}
                  canGrantAccess={canGrantAccess}
                />
              ))
            ) : (
              <div className="text-center p-4 text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No users in this organization</p>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>

    </>
  );
}

interface AddUserDropdownProps {
  organization: {
    organizationId: string;
    organizationName: string;
    users: any[];
  };
  apiKeys: any[];
  allUsers: any[];
  grantedAccess: Record<string, string[]>;
  onGrantAccess: (apiKeyId: string, userId: string) => void;
}

function AddUserDropdown({ organization, apiKeys, allUsers, grantedAccess, onGrantAccess }: AddUserDropdownProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  // Get users who are not already in this organization and are not admins
  const availableUsers = allUsers.filter(user => 
    !organization.users.find(orgUser => orgUser.user_id === user.user_id) && 
    !user.is_admin
  );

  // Filter users based on search term
  const filteredUsers = availableUsers.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    return (
      user.full_name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower)
    );
  });

  const handleAddUser = (user: any) => {
    // Grant access to the first available API key for this organization
    const firstApiKey = apiKeys[0];
    if (firstApiKey) {
      onGrantAccess(firstApiKey.id, user.user_id);
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  if (availableUsers.length === 0) {
    return null;
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          size="sm" 
          variant="outline" 
          className="h-8 w-8 p-0 hover:bg-primary hover:text-primary-foreground transition-colors"
          title="Add user to organization"
        >
          <UserPlus className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80 bg-background border shadow-lg z-50 p-0" align="end">
        <div className="p-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-8"
              autoFocus
            />
          </div>
        </div>
        <div className="max-h-64 overflow-y-auto">
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <DropdownMenuItem
                key={user.user_id}
                onClick={() => handleAddUser(user)}
                className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50 focus:bg-muted/50"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar_url} />
                  <AvatarFallback className="text-xs">
                    {user.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {user.full_name || user.email}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
                <UserPlus className="h-4 w-4 text-muted-foreground" />
              </DropdownMenuItem>
            ))
          ) : (
            <div className="p-4 text-center text-muted-foreground">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">
                {searchTerm ? 'No users found matching your search' : 'No available users to add'}
              </p>
            </div>
          )}
        </div>
        {filteredUsers.length > 0 && (
          <div className="p-2 border-t bg-muted/20">
            <p className="text-xs text-muted-foreground text-center">
              Click on a user to add them to this organization
            </p>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface UserApiKeyCardProps {
  user: any;
  apiKeys: any[];
  grantedAccess: Record<string, string[]>;
  onGrantAccess: (apiKeyId: string, userId: string) => void;
  onRevokeAccess: (apiKeyId: string, userId: string) => void;
  isCurrentUser: boolean;
  canGrantAccess: boolean;
}

function UserApiKeyCard({ user, apiKeys, grantedAccess, onGrantAccess, onRevokeAccess, isCurrentUser, canGrantAccess }: UserApiKeyCardProps) {
  const userGrantedKeys = grantedAccess[user.user_id] || [];
  
  // Get all API keys that are not owned by this user (for granting access)
  const availableApiKeys = apiKeys.filter(key => key.user_id !== user.user_id);
  // Get API keys that haven't been granted yet
  const ungrantedApiKeys = availableApiKeys.filter(key => !userGrantedKeys.includes(key.id));
  
  return (
    <div className="border rounded-lg p-2 bg-muted/20">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6">
            <AvatarImage src={user.avatar_url} />
            <AvatarFallback className="text-xs">
              {user.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-1">
              <p className="font-medium text-xs">{user.full_name || user.email}</p>
              {isCurrentUser && (
                <Badge variant="outline" className="text-xs py-0 px-1">You</Badge>
              )}
              {user.is_admin && (
                <Badge variant="default" className="text-xs py-0 px-1">Admin</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Badge variant="outline" className="text-xs py-0 px-1">{userGrantedKeys.length} Granted</Badge>
          {canGrantAccess && !isCurrentUser && ungrantedApiKeys.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline" className="flex items-center gap-1 text-xs">
                  <Plus className="h-3 w-3" />
                  Grant
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64 bg-background border shadow-lg z-50">
                {ungrantedApiKeys.map((key) => (
                  <DropdownMenuItem
                    key={key.id}
                    onClick={() => onGrantAccess(key.id, user.user_id)}
                    className="flex items-center gap-2 p-2 cursor-pointer hover:bg-muted"
                  >
                    <Key className="h-3 w-3 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium">
                        {key.organization_name || 'Organization API Key'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Created: {new Date(key.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
      
      {userGrantedKeys.length > 0 && (
        <div className="space-y-1 mt-1">
          {userGrantedKeys.map((grantedKeyId) => {
            const key = apiKeys.find(k => k.id === grantedKeyId);
            if (!key) return null;
            
            return (
              <div key={key.id} className="flex items-center justify-between p-1.5 bg-background rounded text-xs">
                <div className="flex items-center gap-1.5">
                  <Key className="h-2.5 w-2.5 text-muted-foreground" />
                  <span className="font-medium text-xs">
                    {key.organization_name || 'API Key'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="default" className="text-xs py-0 px-1">
                    <CheckCircle className="h-2 w-2 mr-0.5" />
                    Granted
                  </Badge>
                  {canGrantAccess && !isCurrentUser && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onRevokeAccess(key.id, user.user_id)}
                      className="h-5 w-5 p-0"
                    >
                      <X className="h-2.5 w-2.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}