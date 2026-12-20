import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { pulse } from './Sheet';

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setMessage(''), 2200);
    return () => clearTimeout(timer);
  }, [message, value]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('Copied');
      pulse();
    } catch {
      setMessage('Copy failed. Select text manually.');
    }
  }
  return <button className="copy" onClick={copy}><Icon name="copy" /><span role="status">{message || label}</span></button>;
}
