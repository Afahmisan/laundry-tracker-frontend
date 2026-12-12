function Icon({ children, size = 20, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export function IconWash(props) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="8" x2="21" y2="8" />
      <circle cx="12" cy="14.5" r="4" />
    </Icon>
  );
}

export function IconIron(props) {
  return (
    <Icon {...props}>
      <path d="M5 17h15l-2-7H10a5 5 0 0 0-5 5v2Z" />
      <path d="M10 10V7h7" />
    </Icon>
  );
}

export function IconBox(props) {
  return (
    <Icon {...props}>
      <path d="M3 7l9-4 9 4v10l-9 4-9-4V7Z" />
      <path d="M3 7l9 4 9-4" />
      <line x1="12" y1="11" x2="12" y2="21" />
    </Icon>
  );
}

export function IconTruck(props) {
  return (
    <Icon {...props}>
      <path d="M2 6h12v10H2z" />
      <path d="M14 10h5l3 3v3h-8z" />
      <circle cx="6.5" cy="18" r="2" />
      <circle cx="17.5" cy="18" r="2" />
    </Icon>
  );
}

export function IconBag(props) {
  return (
    <Icon {...props}>
      <path d="M5 8h14l-1 13H6L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </Icon>
  );
}

export function IconCheck(props) {
  return (
    <Icon {...props}>
      <polyline points="4 12 9.5 17.5 20 6.5" />
    </Icon>
  );
}

export function IconClock(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </Icon>
  );
}

export function IconReceipt(props) {
  return (
    <Icon {...props}>
      <path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" />
      <line x1="8" y1="8" x2="16" y2="8" />
      <line x1="8" y1="12" x2="14" y2="12" />
    </Icon>
  );
}

export function IconWhatsApp(props) {
  return (
    <Icon {...props}>
      <path d="M4 20l1.4-4.2A8 8 0 1 1 8.2 18.6L4 20Z" />
      <path d="M9.5 9.5c.4 1.8 2.2 3.6 4 4l1.3-1.1 2 .9-.5 1.8c-1.8.4-4.6-.7-6.6-2.7s-3.1-4.8-2.7-6.6l1.8-.5.9 2-1.2 1.2Z" />
    </Icon>
  );
}

export function IconPrinter(props) {
  return (
    <Icon {...props}>
      <polyline points="6 9 6 3 18 3 18 9" />
      <rect x="3" y="9" width="18" height="8" rx="1" />
      <rect x="6" y="14" width="12" height="7" />
    </Icon>
  );
}

export function IconPlus(props) {
  return (
    <Icon {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </Icon>
  );
}

export function IconMinus(props) {
  return (
    <Icon {...props}>
      <line x1="5" y1="12" x2="19" y2="12" />
    </Icon>
  );
}

export function IconAlert(props) {
  return (
    <Icon {...props}>
      <polygon points="12 3 22 20 2 20" />
      <line x1="12" y1="9" x2="12" y2="14" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </Icon>
  );
}

export function IconSearch(props) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="7" />
      <line x1="15.8" y1="15.8" x2="21" y2="21" />
    </Icon>
  );
}

export function IconEye(props) {
  return (
    <Icon {...props}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  );
}

export function IconEyeOff(props) {
  return (
    <Icon {...props}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A10.6 10.6 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.9" />
      <path d="M6.6 6.6C3.9 8.4 2 12 2 12s3.5 6 10 6a10 10 0 0 0 4.5-1.1" />
    </Icon>
  );
}

export function IconCopy(props) {
  return (
    <Icon {...props}>
      <rect x="9" y="9" width="12" height="12" rx="1" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </Icon>
  );
}
