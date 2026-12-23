import { BrandLogo } from '@/components/BrandLogo';
import { navigateTo } from '@/lib/router';

export function PublicFooter() {
  return (
    <footer className="border-t border-charcoal-800 bg-charcoal-950 text-charcoal-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo tone="light" />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-charcoal-400">
              AI-powered civic intelligence and smart governance platform. Automatically
              classifies citizen infrastructure complaints, computes transparent priority scores,
              routes to municipal departments, enforces SLAs, and turns operational logs into
              preventive civic insights.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded border border-charcoal-800 bg-charcoal-900 px-2.5 py-1.5 font-mono text-[10.5px] text-charcoal-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Local-first demo · Rule-based CivicNLP v2.4 · Persisted in Browser LocalStorage
            </p>
          </div>

          <div>
            <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ivory-200">
              Citizen Services
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/citizen')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Citizen Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/citizen/report')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Report an Issue
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/citizen/complaints')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  My Complaints
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/citizen/track')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Track Complaint
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ivory-200">
              Governance Console
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/admin')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Executive Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/admin/complaints')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Complaint Management
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/admin/ai')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  AI Intelligence Studio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/admin/automation')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Automation Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('/admin/insights')}
                  className="hover:text-ivory-50 transition-colors"
                >
                  Civic Insights
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-charcoal-800 pt-6 text-[11px] text-charcoal-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CivicPulse Platform. Zero external APIs or keys required.</p>
          <p className="font-mono text-[10.5px]">Modular architecture ready for live LLM/GIS integration</p>
        </div>
      </div>
    </footer>
  );
}
