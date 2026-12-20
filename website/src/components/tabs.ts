import type { KeyboardEvent } from 'react';

export function selectTab(event: KeyboardEvent<HTMLButtonElement>) {
  const tabs = Array.from(event.currentTarget.parentElement!.querySelectorAll('button'));
  const index = tabs.indexOf(event.currentTarget);
  const positions: Record<string, number> = {
    ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1,
  };
  if (!(event.key in positions)) return;
  event.preventDefault();
  const next = tabs[(positions[event.key] + tabs.length) % tabs.length];
  next.focus();
  next.click();
}
