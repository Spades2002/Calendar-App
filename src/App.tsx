import {useCallback, useEffect, useState} from 'react';
import {Loader2} from 'lucide-react';
import type {AuthUser} from './types/calendar';
import {calendarService} from './lib/calendarService';
import {isSupabaseConfigured, supabase} from './lib/supabase';
import {LandingPage} from './pages/LandingPage';
import {AuthPage} from './pages/AuthPage';
import {DashboardPage} from './pages/DashboardPage';
import {EditorPage} from './pages/EditorPage';
import {RECIPIENT_TOKEN_STORAGE_KEY, RecipientPage} from './pages/RecipientPage';
import {OfflineBanner} from './components/PWAInstallControls';

type AppRoute =
  | {kind: 'landing'}
  | {kind: 'auth'}
  | {kind: 'dashboard'}
  | {kind: 'editor'; calendarId: string}
  | {kind: 'recipient'; token: string};

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname;
  const recipientMatch = path.match(/^\/c\/([A-Za-z0-9_-]{24,128})\/?$/);
  if (recipientMatch) {
    return {kind: 'recipient', token: recipientMatch[1]};
  }
  if (path === '/signin') {
    return {kind: 'auth'};
  }
  if (path === '/calendars') {
    return {kind: 'dashboard'};
  }
  const editorMatch = path.match(/^\/calendars\/([0-9a-f-]{36})\/?$/i);
  if (editorMatch) {
    return {kind: 'editor', calendarId: editorMatch[1]};
  }
  return {kind: 'landing'};
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const navigate = useCallback((next: AppRoute, replace = false) => {
    let targetPath = '/';
    if (next.kind === 'auth') targetPath = '/signin';
    else if (next.kind === 'dashboard') targetPath = '/calendars';
    else if (next.kind === 'editor') targetPath = `/calendars/${next.calendarId}`;
    else if (next.kind === 'recipient') targetPath = `/c/${next.token}`;

    if (window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState(null, '', targetPath);
      } else {
        window.history.pushState(null, '', targetPath);
      }
    }
    setRoute(next);
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const currentUser = await calendarService.getCurrentUser();
      if (!active) return;
      setUser(currentUser);
      setCheckingAuth(false);

      // If launched as an installed standalone PWA at "/" with a saved recipient token
      // and no creator session, reopen her calendar automatically
      const initialRoute = parseRouteFromLocation();
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as {standalone?: boolean}).standalone === true;

      if (initialRoute.kind === 'landing' && isStandalone && !currentUser) {
        try {
          const savedToken = localStorage.getItem(RECIPIENT_TOKEN_STORAGE_KEY);
          if (savedToken && /^[A-Za-z0-9_-]{24,128}$/.test(savedToken)) {
            navigate({kind: 'recipient', token: savedToken}, true);
          }
        } catch {
          // Ignore storage error
        }
      }
    }

    void bootstrap();

    if (isSupabaseConfigured && supabase) {
      const {data: sub} = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        if (session?.user) {
          setUser({id: session.user.id, email: session.user.email ?? ''});
        } else {
          setUser(null);
        }
      });
      return () => {
        active = false;
        sub.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleStartCreator = () => {
    if (user) {
      navigate({kind: 'dashboard'});
    } else {
      navigate({kind: 'auth'});
    }
  };

  if (route.kind === 'recipient') {
    return (
      <>
        <RecipientPage
          token={route.token}
          onGoHome={() => {
            try {
              localStorage.removeItem(RECIPIENT_TOKEN_STORAGE_KEY);
            } catch {
              // Ignore
            }
            navigate({kind: 'landing'});
          }}
        />
        <OfflineBanner />
      </>
    );
  }

  if (checkingAuth && (route.kind === 'dashboard' || route.kind === 'editor')) {
    return (
      <div className="min-h-screen bg-[#FAF5EB] flex items-center justify-center gap-2.5 text-sm text-[#4A0E1B]">
        <Loader2 className="w-5 h-5 animate-spin text-[#9E1B24]" aria-hidden="true" />
        <span>Checking your session…</span>
      </div>
    );
  }

  if (route.kind === 'auth') {
    if (user) {
      return (
        <>
          <DashboardPage
            user={user}
            onSelectCalendar={(calendarId) => navigate({kind: 'editor', calendarId})}
            onSignedOut={() => {
              setUser(null);
              navigate({kind: 'landing'});
            }}
            onGoHome={() => navigate({kind: 'landing'})}
          />
          <OfflineBanner />
        </>
      );
    }

    return (
      <>
        <AuthPage
          onBack={() => navigate({kind: 'landing'})}
          onAuthenticated={(authUser) => {
            setUser(authUser);
            navigate({kind: 'dashboard'});
          }}
        />
        <OfflineBanner />
      </>
    );
  }

  if (route.kind === 'dashboard') {
    if (!user) {
      return (
        <>
          <AuthPage
            onBack={() => navigate({kind: 'landing'})}
            onAuthenticated={(authUser) => {
              setUser(authUser);
              navigate({kind: 'dashboard'});
            }}
          />
          <OfflineBanner />
        </>
      );
    }
    return (
      <>
        <DashboardPage
          user={user}
          onSelectCalendar={(calendarId) => navigate({kind: 'editor', calendarId})}
          onSignedOut={() => {
            setUser(null);
            navigate({kind: 'landing'});
          }}
          onGoHome={() => navigate({kind: 'landing'})}
        />
        <OfflineBanner />
      </>
    );
  }

  if (route.kind === 'editor') {
    if (!user) {
      return (
        <>
          <AuthPage
            onBack={() => navigate({kind: 'landing'})}
            onAuthenticated={(authUser) => {
              setUser(authUser);
              navigate({kind: 'editor', calendarId: route.calendarId});
            }}
          />
          <OfflineBanner />
        </>
      );
    }
    return (
      <>
        <EditorPage
          user={user}
          calendarId={route.calendarId}
          onBack={() => navigate({kind: 'dashboard'})}
        />
        <OfflineBanner />
      </>
    );
  }

  return (
    <>
      <LandingPage isSignedIn={Boolean(user)} onStartCreator={handleStartCreator} />
      <OfflineBanner />
    </>
  );
}
