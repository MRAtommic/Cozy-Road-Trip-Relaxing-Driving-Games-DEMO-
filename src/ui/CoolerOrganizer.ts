export interface CoolerItemDef {
  kind: 'pork' | 'beef' | 'shrimp' | 'water' | 'beer' | 'liquor' | 'tea' | 'ice';
  label: string;
  w: number;
  h: number;
  color: string;
  accent: string;
  price: number;
  hunger?: number;
  thirst?: number;
  energy?: number;
  mood?: number;
  iconSvg: string;
}

export interface CoolerPlacedItem {
  uid: number;
  kind: CoolerItemDef['kind'];
  x: number;
  y: number;
  rot: 0 | 90;
}

export const COOLER_CATALOG: CoolerItemDef[] = [
  {
    kind: 'pork',
    label: 'หมูสามชั้นสด',
    w: 96,
    h: 58,
    color: '#d97a72',
    accent: '#fff1ed',
    price: 95,
    hunger: 48,
    mood: 15,
    iconSvg: `<svg width="24" height="18" viewBox="0 0 24 18"><rect x="1" y="2" width="22" height="14" rx="3" fill="#b84a42" stroke="#fff3ef" stroke-width="1.5"/><path d="M3 7h18M3 11h18" stroke="#f7cfc8" stroke-width="2"/></svg>`,
  },
  {
    kind: 'beef',
    label: 'เนื้อโคขุน',
    w: 92,
    h: 62,
    color: '#9e2f2b',
    accent: '#f5d6cf',
    price: 180,
    hunger: 65,
    energy: 18,
    mood: 22,
    iconSvg: `<svg width="24" height="18" viewBox="0 0 24 18"><ellipse cx="12" cy="9" rx="10" ry="7" fill="#7c1d1a" stroke="#f4d8d2" stroke-width="1.5"/><path d="M7 7c2 3 6 1 9 4" stroke="#f6c7be" stroke-width="1.5" fill="none"/></svg>`,
  },
  {
    kind: 'shrimp',
    label: 'กุ้งแม่น้ำ',
    w: 88,
    h: 54,
    color: '#ea7c42',
    accent: '#ffedd5',
    price: 150,
    hunger: 52,
    energy: 20,
    mood: 20,
    iconSvg: `<svg width="24" height="18" viewBox="0 0 24 18"><path d="M5 12c0-6 10-8 14-3-2 4-7 5-11 4" stroke="#fff1e2" stroke-width="2.2" fill="#d45d28"/></svg>`,
  },
  {
    kind: 'water',
    label: 'น้ำดื่มเย็น',
    w: 50,
    h: 92,
    color: '#3b82b8',
    accent: '#e0f2fe',
    price: 25,
    thirst: 45,
    energy: 10,
    iconSvg: `<svg width="18" height="24" viewBox="0 0 18 24"><rect x="6" y="1" width="6" height="3" fill="#bae6fd"/><rect x="4" y="4" width="10" height="18" rx="3" fill="#60a5fa" stroke="#e0f2fe" stroke-width="1.4"/></svg>`,
  },
  {
    kind: 'beer',
    label: 'เบียร์แช่เย็น',
    w: 46,
    h: 82,
    color: '#2c6b3f',
    accent: '#fef08a',
    price: 65,
    thirst: 25,
    mood: 26,
    iconSvg: `<svg width="18" height="24" viewBox="0 0 18 24"><rect x="6" y="1" width="6" height="4" fill="#d4a338"/><rect x="4" y="6" width="10" height="16" rx="2" fill="#166534" stroke="#fef08a" stroke-width="1.2"/></svg>`,
  },
  {
    kind: 'liquor',
    label: 'เหล้าชิลล์เย็น',
    w: 52,
    h: 104,
    color: '#7c3f1d',
    accent: '#fde68a',
    price: 160,
    thirst: 18,
    mood: 38,
    iconSvg: `<svg width="18" height="24" viewBox="0 0 18 24"><rect x="7" y="1" width="4" height="6" fill="#5c2d14"/><rect x="4" y="7" width="10" height="15" rx="2" fill="#92400e" stroke="#fde68a" stroke-width="1.3"/></svg>`,
  },
  {
    kind: 'tea',
    label: 'ชาไทยเย็น',
    w: 54,
    h: 78,
    color: '#d97706',
    accent: '#fef3c7',
    price: 35,
    thirst: 35,
    energy: 28,
    mood: 16,
    iconSvg: `<svg width="18" height="24" viewBox="0 0 18 24"><path d="M5 6h8l-1 15H6z" fill="#ea580c" stroke="#fef3c7" stroke-width="1.3"/><line x1="9" y1="1" x2="11" y2="8" stroke="#fde68a" stroke-width="1.6"/></svg>`,
  },
  {
    kind: 'ice',
    label: 'ถุงน้ำแข็ง',
    w: 84,
    h: 72,
    color: '#67b7dc',
    accent: '#f0f9ff',
    price: 25,
    iconSvg: `<svg width="24" height="20" viewBox="0 0 24 20"><polygon points="4,4 12,2 20,6 18,16 6,17" fill="#bae6fd" stroke="#ffffff" stroke-width="1.4"/></svg>`,
  },
];

export const COOLER_W = 540;
export const COOLER_H = 300;

export function getCoolerDef(kind: CoolerItemDef['kind']): CoolerItemDef {
  return COOLER_CATALOG.find((c) => c.kind === kind) ?? COOLER_CATALOG[0];
}

/**
 * Mounts an interactive, touch- and mouse-friendly Free-Drag Icebox Cooler cavity.
 * Players can freely drag pork, beef, water, beer, liquor, tea & ice anywhere inside!
 */
export function mountCoolerOrganizer(
  host: HTMLElement,
  items: CoolerPlacedItem[],
  selectedUid: number | null,
  callbacks: {
    onSelect: (uid: number | null) => void;
    onMove: (uid: number, x: number, y: number) => void;
  }
): () => void {
  host.innerHTML = '';
  const tray = document.createElement('div');
  tray.className = 'cooler-tray';
  tray.style.width = `${COOLER_W}px`;
  tray.style.height = `${COOLER_H}px`;

  const iceBg = document.createElement('div');
  iceBg.className = 'cooler-ice-bed';
  tray.appendChild(iceBg);

  const cleanups: Array<() => void> = [];

  for (const item of items) {
    const def = getCoolerDef(item.kind);
    const dw = item.rot === 90 ? def.h : def.w;
    const dh = item.rot === 90 ? def.w : def.h;

    const el = document.createElement('div');
    el.className = `cooler-item ${selectedUid === item.uid ? 'selected' : ''}`;
    el.style.width = `${dw}px`;
    el.style.height = `${dh}px`;
    el.style.left = `${Math.max(4, Math.min(COOLER_W - dw - 4, item.x))}px`;
    el.style.top = `${Math.max(4, Math.min(COOLER_H - dh - 4, item.y))}px`;
    el.style.background = def.color;
    el.style.borderColor = def.accent;
    el.innerHTML = `
      <div class="cooler-item-icon">${def.iconSvg}</div>
      <div class="cooler-item-lbl">${def.label}</div>
    `;

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origX = item.x;
    let origY = item.y;

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      el.setPointerCapture(e.pointerId);
      const rect = tray.getBoundingClientRect();
      const scale = COOLER_W / Math.max(1, rect.width);
      startX = e.clientX * scale;
      startY = e.clientY * scale;
      origX = parseFloat(el.style.left) || item.x;
      origY = parseFloat(el.style.top) || item.y;
      el.classList.add('dragging');
      callbacks.onSelect(item.uid);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      e.preventDefault();
      const rect = tray.getBoundingClientRect();
      const scale = COOLER_W / Math.max(1, rect.width);
      const nx = Math.max(4, Math.min(COOLER_W - dw - 4, origX + (e.clientX * scale - startX)));
      const ny = Math.max(4, Math.min(COOLER_H - dh - 4, origY + (e.clientY * scale - startY)));
      el.style.left = `${nx}px`;
      el.style.top = `${ny}px`;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      el.classList.remove('dragging');
      const nx = Math.round(parseFloat(el.style.left) || item.x);
      const ny = Math.round(parseFloat(el.style.top) || item.y);
      callbacks.onMove(item.uid, nx, ny);
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    cleanups.push(() => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    });
    tray.appendChild(el);
  }

  tray.addEventListener('pointerdown', (e) => {
    if (e.target === tray || e.target === iceBg) {
      callbacks.onSelect(null);
    }
  });

  host.appendChild(tray);
  return () => {
    for (const fn of cleanups) fn();
  };
}
