import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export default function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col">
      <header className="border-b border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight text-[#0F172A]">
            SiteAds Studio
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <h1
              className="font-display font-bold tracking-tight text-[#0F172A] leading-[1.08]"
              style={{ fontSize: 'clamp(2rem, 4vw, 3rem)' }}
            >
              Build custom site ads and verify directly in Google Search Console.
            </h1>

            <p className="text-base text-[#475569] leading-relaxed max-w-[54ch]">
              Sign in with your Google account to connect Google Search Console and Google Site Verification, generate your sitemap and SEO tags, verify website ownership, and submit pages directly.
            </p>

            <ul className="space-y-3 text-sm text-[#334155]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <span>Add your websites and view real Google Search Console properties.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <span>Generate verification tokens and confirm site ownership in one flow.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <span>Submit generated sitemaps, inspect Google indexing, and export custom site ads.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-8 flex flex-col justify-center space-y-6">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Connect your Google account
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Grants access only to Google Search Console and Google Site Verification with your permission.
              </p>
            </div>

            {notice && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isSigningIn}
              onClick={onSignIn}
              className="w-full h-11 px-4 bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-[#747775] rounded-full inline-flex items-center justify-center gap-3 text-sm font-medium text-[#1F1F1F] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSigningIn ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
              ) : (
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  className="w-5 h-5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              )}
              <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>

            <p className="text-xs text-[#64748B] leading-relaxed">
              Your session stays active in memory only and is cleared immediately when you sign out.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
