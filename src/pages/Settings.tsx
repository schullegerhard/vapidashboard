import { useState } from 'react';
import { User, Key, ArrowLeft, Building2, MessageSquarePlus, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { VapiApiKeySection } from '@/components/settings/VapiApiKeySection';
import { OrganizationSection } from '@/components/settings/OrganizationSection';
import { FeatureRequestSection } from '@/components/settings/FeatureRequestSection';
import { InvoiceSection } from '@/components/settings/InvoiceSection';
import { AppSidebar, ApiKeyProvider } from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { useProfile } from '@/hooks/useProfile';

const Settings = () => {
  const [activeMenuItem, setActiveMenuItem] = useState('Profile');
  const navigate = useNavigate();
  const { data: profile } = useProfile();

  // Check if user is admin
  const isAdmin = profile?.is_admin || false;

  // Render content for each menu item
  const renderMenuContent = () => {
    switch (activeMenuItem) {
      case 'Profile':
        return <ProfileForm />;
      case 'Vapi API Key':
        return <VapiApiKeySection />;
      case 'Organization':
        return <OrganizationSection />;
      case 'Feature Requests':
        return <FeatureRequestSection />;
      case 'Invoice':
        return <InvoiceSection />;
      default:
        return null;
    }
  };

  return (
    <ApiKeyProvider>
      <SidebarProvider>
        <div className="flex h-screen w-full">
          {!['Profile', 'Vapi API Key', 'Organization', 'Feature Requests', 'Invoice'].includes(activeMenuItem) && <AppSidebar />}
          <SidebarInset className="flex-1">
            <main className="flex h-full">
              {/* Left Panel - Menu Items */}
              <div className="w-1/5 border-r border-border bg-muted/20">
                <div className="p-4 border-b border-border">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('/dashboard/overview')}
                      className="p-2 h-8 w-8"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="text-lg font-semibold">Settings</h2>
                  </div>
                </div>
                <div className="flex flex-col p-2">
                  <Button 
                    variant={activeMenuItem === 'Profile' ? 'secondary' : 'ghost'} 
                    className="justify-start gap-3 px-4 py-3 rounded-lg text-sm font-normal mb-1"
                    onClick={() => setActiveMenuItem('Profile')}
                  >
                    <User className="h-4 w-4" />
                    Profile
                  </Button>
                  {isAdmin && (
                    <Button 
                      variant={activeMenuItem === 'Vapi API Key' ? 'secondary' : 'ghost'} 
                      className="justify-start gap-3 px-4 py-3 rounded-lg text-sm font-normal mb-1"
                      onClick={() => setActiveMenuItem('Vapi API Key')}
                    >
                      <Key className="h-4 w-4" />
                      Vapi API Key
                    </Button>
                  )}
                  {isAdmin && (
                    <Button 
                      variant={activeMenuItem === 'Organization' ? 'secondary' : 'ghost'} 
                      className="justify-start gap-3 px-4 py-3 rounded-lg text-sm font-normal mb-1"
                      onClick={() => setActiveMenuItem('Organization')}
                    >
                      <Building2 className="h-4 w-4" />
                      Organization
                    </Button>
                  )}
                  <Button 
                    variant={activeMenuItem === 'Feature Requests' ? 'secondary' : 'ghost'} 
                    className="justify-start gap-3 px-4 py-3 rounded-lg text-sm font-normal mb-1"
                    onClick={() => setActiveMenuItem('Feature Requests')}
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    Feature Requests
                  </Button>
                  <Button 
                    variant={activeMenuItem === 'Invoice' ? 'secondary' : 'ghost'} 
                    className="justify-start gap-3 px-4 py-3 rounded-lg text-sm font-normal mb-1"
                    onClick={() => setActiveMenuItem('Invoice')}
                  >
                    <FileText className="h-4 w-4" />
                    Invoice
                  </Button>
                </div>
              </div>
              
              {/* Right Panel - Content */}
              <div className="flex-1 bg-background">
                {renderMenuContent()}
              </div>
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ApiKeyProvider>
  );
};

export default Settings;