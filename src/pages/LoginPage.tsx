import { useState } from 'react';
import { ArrowLeft, ArrowRight, Shield, UserCircle2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Button, Card, FieldWrapper, Input, Select } from '@/components/ui/Primitives';
import { DEMO_USERS, WARDS } from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames, createUid } from '@/utils/format';

export function LoginPage({ defaultRole }: { defaultRole?: string }) {
  const { login } = useCivicPulse();
  const [tab, setTab] = useState<'citizen' | 'admin'>(
    defaultRole === 'admin' ? 'admin' : 'citizen',
  );
  const [customName, setCustomName] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customWard, setCustomWard] = useState(WARDS[0]);
  const [formError, setFormError] = useState('');

  const citizens = DEMO_USERS.filter((u) => u.role === 'citizen');
  const admins = DEMO_USERS.filter((u) => u.role === 'admin');

  const handleQuickLogin = (userId: string) => {
    const user = DEMO_USERS.find((u) => u.id === userId);
    if (!user) return;
    login(user);
    navigateTo(user.role === 'admin' ? '/admin' : '/citizen');
  };

  const handleCustomCitizen = (e: React.FormEvent) => {
    e.preventDefault();
    if (customName.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^\d{10}$/.test(customPhone.trim())) {
      setFormError('Enter a valid 10-digit mobile number.');
      return;
    }
    setFormError('');
    login({
      id: createUid('cit'),
      role: 'citizen',
      name: customName.trim(),
      phone: customPhone.trim(),
      ward: customWard,
    });
    navigateTo('/citizen');
  };

  return (
    <div className="min-h-screen bg-charcoal-950 text-ivory-50 cp-grid-pattern flex flex-col">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <button type="button" onClick={() => navigateTo('/')} aria-label="Back to home">
          <BrandLogo tone="light" />
        </button>
        <button
          type="button"
          onClick={() => navigateTo('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-300 hover:text-ivory-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-8 sm:px-6">
        <div className="grid w-full gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-4">
            <span className="inline-flex w-fit items-center gap-1.5 rounded border border-emerald-500/35 bg-emerald-950/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
              Demo Role Access · Local Auth
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Choose your CivicPulse workspace
            </h1>
            <p className="text-xs leading-relaxed text-charcoal-300 sm:text-sm">
              Sign in instantly with a sample citizen or administrator profile. No external
              accounts, passwords, or API keys are required — sessions persist locally in your
              browser.
            </p>
            <div className="rounded-md border border-charcoal-800 bg-charcoal-900/80 p-3.5 text-xs text-charcoal-300 space-y-1">
              <p className="font-semibold text-ivory-100">End-to-End Demo Tip</p>
              <p>
                Log in as <strong className="text-emerald-300">Ananya Reddy</strong> to submit a
                complaint, then switch to{' '}
                <strong className="text-ember-400">Vikram Deshmukh</strong> to manage escalations,
                AI overrides, and insights.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card className="!bg-ivory-100 !text-charcoal-900 p-5 sm:p-6">
              <div className="mb-5 grid grid-cols-2 gap-1 rounded-md bg-ivory-200 p-1">
                <button
                  type="button"
                  onClick={() => setTab('citizen')}
                  className={classNames(
                    'flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold transition-colors',
                    tab === 'citizen'
                      ? 'bg-charcoal-900 text-ivory-50'
                      : 'text-charcoal-700 hover:text-charcoal-950',
                  )}
                >
                  <UserCircle2 className="h-3.5 w-3.5" />
                  Citizen Portal
                </button>
                <button
                  type="button"
                  onClick={() => setTab('admin')}
                  className={classNames(
                    'flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold transition-colors',
                    tab === 'admin'
                      ? 'bg-charcoal-900 text-ivory-50'
                      : 'text-charcoal-700 hover:text-charcoal-950',
                  )}
                >
                  <Shield className="h-3.5 w-3.5" />
                  Administrator
                </button>
              </div>

              {tab === 'citizen' ? (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal-500">
                      Quick Citizen Profiles
                    </p>
                    <div className="space-y-2">
                      {citizens.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleQuickLogin(u.id)}
                          className="flex w-full items-center justify-between rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-left transition-colors hover:border-emerald-600 hover:bg-emerald-50/40"
                        >
                          <div>
                            <p className="text-sm font-semibold text-charcoal-900">{u.name}</p>
                            <p className="text-[11px] text-charcoal-500">
                              {u.ward} · {u.phone}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-emerald-700" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-ivory-300 pt-4">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-charcoal-500">
                      Or Create Custom Citizen Session
                    </p>
                    <form onSubmit={handleCustomCitizen} className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FieldWrapper label="Full Name" required>
                          <Input
                            value={customName}
                            onChange={(e) => setCustomName(e.target.value)}
                            placeholder="e.g., Srinivas Rao"
                          />
                        </FieldWrapper>
                        <FieldWrapper label="Mobile Number" required>
                          <Input
                            value={customPhone}
                            onChange={(e) => setCustomPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="10-digit number"
                          />
                        </FieldWrapper>
                      </div>
                      <FieldWrapper label="Primary Ward">
                        <Select value={customWard} onChange={(e) => setCustomWard(e.target.value)}>
                          {WARDS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </Select>
                      </FieldWrapper>
                      {formError && <p className="text-xs font-medium text-brick-600">{formError}</p>}
                      <Button type="submit" className="w-full" size="md">
                        Enter Citizen Portal
                      </Button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal-500">
                    Select Municipal Authority Profile
                  </p>
                  {admins.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleQuickLogin(u.id)}
                      className="flex w-full items-center justify-between rounded-md border border-ivory-300 bg-ivory-50 px-4 py-3 text-left transition-colors hover:border-ember-600 hover:bg-ember-50/40"
                    >
                      <div>
                        <p className="text-sm font-bold text-charcoal-900">{u.name}</p>
                        <p className="text-xs text-charcoal-600">{u.title}</p>
                        <p className="mt-0.5 font-mono text-[10.5px] text-charcoal-500">
                          {u.email}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-ember-600 shrink-0" />
                    </button>
                  ))}
                  <p className="pt-2 text-[11px] text-charcoal-500">
                    Administrator profiles have full visibility across all departments, AI scoring
                    rules, SLA escalations, and civic insights.
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
