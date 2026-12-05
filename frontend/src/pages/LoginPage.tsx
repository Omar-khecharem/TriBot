import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, Eye, EyeOff, LockKeyhole, ScanLine, ShieldCheck, UserRound } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { API_BASE_URL } from '../services/api';
import { getApiErrorMessage } from '../utils/errors';

export function LoginPage() {
  usePageTitle('Operator access');

  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(username, password);
      navigate('/', { replace: true });
    } catch (loginError) {
      if (axios.isAxiosError(loginError) && loginError.response?.status === 401) {
        setError('Those operator credentials were not accepted. Check both fields and try again.');
      } else if (axios.isAxiosError(loginError) && !loginError.response) {
        setError(
          'Cannot reach the operations API. Confirm the backend is running before signing in.',
        );
      } else {
        setError(getApiErrorMessage(loginError));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.15fr_0.85fr]">
      <section className="relative hidden overflow-hidden bg-forest px-10 py-10 text-paper lg:flex lg:flex-col">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.07]" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-40 top-[12%] h-[520px] w-[520px] rounded-full border border-lime/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-20 top-[22%] h-[340px] w-[340px] rounded-full border border-lime/[0.07]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-[-160px] left-[-120px] h-[420px] w-[420px] rounded-full bg-lime/[0.06] blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between">
          <Logo inverted />
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-paper/35">
            Operations access · 01
          </span>
        </div>

        <div className="relative my-auto max-w-[680px] py-16">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-px w-10 bg-lime" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-lime">
              Waste intelligence, made legible
            </span>
          </div>
          <h1 className="font-display text-[64px] font-light leading-[0.98] tracking-[-0.045em] text-paper xl:text-[78px]">
            See the stream.
            <br />
            <span className="italic text-lime">Keep it clean.</span>
          </h1>
          <p className="mt-7 max-w-md text-[15px] leading-relaxed text-paper/55">
            A focused workspace for detection review, material analytics and the human decisions
            that keep recycled streams accountable.
          </p>

          <div className="mt-14 grid max-w-xl grid-cols-3 gap-5 border-t border-white/10 pt-6">
            {[
              { icon: ScanLine, value: '3', label: 'Material streams' },
              { icon: ShieldCheck, value: 'Human', label: 'Review in the loop' },
              { icon: LockKeyhole, value: 'Basic', label: 'Secured API session' },
            ].map((fact) => {
              const Icon = fact.icon;
              return (
                <div key={fact.label}>
                  <Icon className="h-4 w-4 text-lime/80" aria-hidden="true" />
                  <p className="mt-3 font-display text-2xl font-medium text-paper">{fact.value}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-paper/35">
                    {fact.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-5 font-mono text-[9px] uppercase tracking-[0.14em] text-paper/30">
          <span>TriBot · Waste operations</span>
          <span>{API_BASE_URL.replace(/^https?:\/\//, '')}</span>
        </div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="absolute left-5 top-5 lg:hidden">
          <Logo />
        </div>

        <div className="w-full max-w-[420px] pt-14 lg:pt-0">
          <div className="mb-8 flex items-center gap-3">
            <span className="h-px w-8 bg-lime" aria-hidden="true" />
            <span className="label-mono">Operator sign in</span>
          </div>

          <h2 className="font-display text-[38px] font-medium leading-[1.05] tracking-[-0.03em] text-forest">
            Enter the
            <br />
            operations center.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Use your operator credentials to access live detections, review decisions and material
            analytics.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            <div>
              <label htmlFor="username" className="label-mono mb-2 block">
                Operator username
              </label>
              <div className="relative">
                <UserRound
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Your operator ID"
                  className="field h-12 pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label-mono mb-2 block">
                Password
              </label>
              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="field h-12 pl-10 pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-forest/5 hover:text-forest"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-danger/20 bg-danger/[0.06] px-3.5 py-3 text-xs leading-relaxed text-danger"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={submitting}
              trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              className="mt-2"
            >
              {submitting ? 'Verifying credentials' : 'Enter operations'}
            </Button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 border-t border-line/80 pt-5">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-muted">
              Credentials are verified against the operations API and kept in memory for this tab.
              Nothing is written to local storage.
            </p>
          </div>

          <p className="mt-8 font-mono text-[9px] uppercase tracking-[0.14em] text-muted/60">
            API endpoint · {API_BASE_URL}
          </p>
        </div>
      </section>
    </div>
  );
}
