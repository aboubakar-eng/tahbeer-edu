import React, { StrictMode, Suspense, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { CircleSettingsProvider } from './context/CircleSettingsContext';
import { FeatureFlagsProvider } from './context/FeatureFlagsContext';

const DevDesignSystemShowcase = import.meta.env.DEV
  ? React.lazy(() =>
      import('@tahbeer/ui').then((m) => ({ default: m.DesignSystemShowcase }))
    )
  : null;

// 1. Ensure any legacy Service Worker is unregistered to avoid cached network traps
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister().catch(() => {});
    }
  }).catch(() => {});
}

function RootBootstrap() {
  const [showDevShowcase, setShowDevShowcase] = useState<boolean>(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('dev_ui') === 'showcase' || window.location.hash === '#dev-ui-showcase';
  });

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        setShowDevShowcase((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (import.meta.env.DEV && showDevShowcase && DevDesignSystemShowcase) {
    return (
      <Suspense fallback={null}>
        <DevDesignSystemShowcase onExit={() => setShowDevShowcase(false)} />
      </Suspense>
    );
  }

  return (
    <CircleSettingsProvider>
      <FeatureFlagsProvider>
        <App />
      </FeatureFlagsProvider>
    </CircleSettingsProvider>
  );
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  declare props: { children: React.ReactNode };
  declare state: { hasError: boolean; errorMessage: string };

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'خطأ غير متوقع' };
  }

  componentDidCatch(error: Error) {
    console.error('[Tahbeer UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#FAF9F6] text-slate-900 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center space-y-4">
            <h1 className="text-lg font-bold text-[#064E3B]">تعذر عرض الصفحة مؤقتاً</h1>
            <p className="text-sm text-slate-600">
              حدث خطأ أثناء تحميل الواجهة: {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#064E3B] text-white text-sm font-bold cursor-pointer hover:opacity-95"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <RootBootstrap />
    </RootErrorBoundary>
  </StrictMode>,
);
