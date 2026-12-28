'use client';

import * as React from 'react';
import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

/**
 * Adapted from Metronic demo1 `components/ui/sonner.tsx`.
 * `next-themes` was replaced by Gitira's own admin theme attribute
 * (`data-admin-theme`) so the toast follows the panel theme without a new provider.
 */
const Toaster = ({ theme = 'system', ...props }: ToasterProps) => {
  const [systemDark, setSystemDark] = React.useState(false);

  React.useEffect(() => {
    if (theme !== 'system') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [theme]);

  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  return (
    <div data-gitira-admin data-admin-theme={resolvedTheme}>
      <Sonner
        theme={resolvedTheme}
        className="group toaster [&_[data-type=success]>[data-icon]]:text-success [&_[data-type=success]_[data-title]]:text-success [&_[data-type=info]_[data-title]]:text-info [&_[data-type=error]>[data-icon]]:text-destructive [&_[data-type=error]_[data-title]]:text-destructive"
        toastOptions={{
          classNames: {
            toast:
              'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground! group-[.toaster]:border-border group-[.toaster]:shadow-lg has-[[role=alert]]:border-0! has-[[role=alert]]:shadow-none! has-[[role=alert]]:bg-transparent!',
            description: 'group-[.toast]:text-muted-foreground',
            actionButton:
              'group-[.toast]:rounded-md! group-[.toast]:bg-primary group-[.toast]:text-primary-foreground!',
            cancelButton:
              'group-[.toast]:rounded-md! group-[.toast]:bg-secondary group-[.toast]:text-secondary-foreground!',
          },
        }}
        {...props}
      />
    </div>
  );
};

export { Toaster };
