import { formatRupiah } from '../lib/format.js';

export default function Rupiah({ amount, className = '' }) {
  return <span className={`num ${className}`}>{formatRupiah(amount)}</span>;
}
