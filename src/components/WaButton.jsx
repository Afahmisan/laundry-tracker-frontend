import { buildWaUrl } from '../lib/format.js';
import { IconWhatsApp } from './Icons.jsx';

export default function WaButton({ phone, message, label = 'Kirim WA', primary = false, className = '' }) {
  const url = buildWaUrl(phone, message);

  if (!url) {
    return (
      <button type="button" disabled className={`key key-quiet ${className}`}>
        <IconWhatsApp size={18} />
        <span>No. WA tidak ada</span>
      </button>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`key ${primary ? 'key-primary' : 'key-quiet'} ${className}`}
    >
      <IconWhatsApp size={18} />
      <span>{label}</span>
    </a>
  );
}
