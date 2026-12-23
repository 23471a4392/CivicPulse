import { useState } from 'react';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui/Primitives';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';

export function PublicHeader() {
  const { session, data, updateSettings } = useCivicPulse();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDark = data.settings.theme === 'charcoal';

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    if (window.location.hash !== '#/' && window.location.hash !== '') {
      navigateTo('/');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal-800/90 bg-charcoal-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigateTo('/')}
          className="focus-visible:outline-emerald-400"
          aria-label="CivicPulse home"
        >
          <BrandLogo tone="light" />
        </button>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="text-xs font-medium text-charcoal-300 transition-colors hover:text-ivory-50"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('ai-sandbox')}
            className="text-xs font-medium text-charcoal-300 transition-colors hover:text-ivory-50"
          >
            Live AI Engine
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('capabilities')}
            className="text-xs font-medium text-charcoal-300 transition-colors hover:text-ivory-50"
          >
            Capabilities
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('impact')}
            className="text-xs font-medium text-charcoal-300 transition-colors hover:text-ivory-50"
          >
            Impact
          </button>
          <button
            type="button"
            onClick={() => navigateTo('/citizen/track')}
            className="text-xs font-medium text-charcoal-300 transition-colors hover:text-ivory-50"
          >
            Track Issue
          </button>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={() => updateSettings({ theme: isDark ? 'ivory' : 'charcoal' })}
            aria-label={isDark ? 'Switch to Ivory Daylight theme' : 'Switch to Charcoal Night theme'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-charcoal-700 text-charcoal-300 hover:bg-charcoal-800 hover:text-ivory-50"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigateTo(session?.role === 'citizen' ? '/citizen' : '/login?role=citizen')}
            className="!text-ivory-100 hover:!bg-charcoal-800"
          >
            Citizen Portal
          </Button>
          <Button
            variant="primary"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigateTo(session?.role === 'admin' ? '/admin' : '/login?role=admin')}
          >
            Admin Console
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="rounded-md border border-charcoal-700 p-2 text-ivory-100 md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-charcoal-800 bg-charcoal-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-left text-sm font-medium text-charcoal-300"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ai-sandbox')}
              className="text-left text-sm font-medium text-charcoal-300"
            >
              Live AI Engine
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className="text-left text-sm font-medium text-charcoal-300"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigateTo('/citizen/track');
              }}
              className="text-left text-sm font-medium text-charcoal-300"
            >
              Track Complaint
            </button>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-charcoal-800 pt-3">
              <Button
                variant="outline"
                size="sm"
                className="!border-charcoal-700 !bg-charcoal-900 !text-ivory-100"
                onClick={() => {
                  setMobileOpen(false);
                  navigateTo('/login?role=citizen');
                }}
              >
                Citizen Portal
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setMobileOpen(false);
                  navigateTo('/login?role=admin');
                }}
              >
                Admin Console
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
