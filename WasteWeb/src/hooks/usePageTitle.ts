import { useEffect } from 'react';

export function usePageTitle(title: string): void {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title}  -  TriBot`;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
