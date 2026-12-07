import React from 'react';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MediaUploaderProvider } from '@/components/media/MediaUploader';
import { EditorWorkspace } from '@/components/editor/EditorWorkspace';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class EditorErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center bg-background p-6">
          <div className="max-w-md rounded-2xl border bg-card p-6 text-center shadow-lg">
            <h2 className="text-lg font-semibold text-foreground">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Reload Editor
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <EditorErrorBoundary>
      <TooltipProvider delayDuration={250}>
        <MediaUploaderProvider>
          <EditorWorkspace />
          <Toaster position="bottom-center" richColors closeButton />
        </MediaUploaderProvider>
      </TooltipProvider>
    </EditorErrorBoundary>
  );
}

export default App;
