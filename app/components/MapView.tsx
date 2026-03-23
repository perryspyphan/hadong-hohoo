'use client';
import { useEffect, useRef } from 'react';
import type { Map, Marker } from 'leaflet';

interface Store {
  id: number; name: string; type: string; status: string;
  address: string; district: string; phone: string; hours: string;
  price: number; rating: number; reviews: number; notes: string;
  lat?: number; lng?: number;
}

interface MapViewProps {
  stores: Store[];
  onEdit: (store: Store) => void;
}

const STATUS_COLOR: Record<string, string> = {
  'Đang mở': '#16a34a',
  'Đóng cửa': '#dc2626',
  'Sắp mở': '#d97706',
};

const CATEGORIES: Record<string, string> = {
  'Phở': '🍜', 'Bún': '🍝', 'Cơm': '🍚', 'Bánh mì / Bánh': '🥖',
  'Lẩu': '🫕', 'Nướng / BBQ': '🍖', 'Hải sản': '🦐', 'Chay': '🥗',
  'Fast food': '🍔', 'Cà phê': '☕', 'Khác': '🍽️',
};

export default function MapView({ stores, onEdit }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const markersRef = useRef<Marker[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Dynamically import leaflet (avoid SSR issues)
    import('leaflet').then((L) => {
      // Fix default icon issue with Next.js
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      if (!mapInstanceRef.current && mapRef.current) {
        // Center on Hà Đông, Hà Nội
        mapInstanceRef.current = L.map(mapRef.current).setView([20.9706, 105.7777], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(mapInstanceRef.current);
      }

      // Clear old markers
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];

      const map = mapInstanceRef.current;
      const validStores = stores.filter(s => s.lat && s.lng);

      validStores.forEach(store => {
        const color = STATUS_COLOR[store.status] || '#64748b';
        const icon = CATEGORIES[store.type] || '🍽️';
        const stars = store.rating ? '★'.repeat(Math.floor(store.rating)) + '☆'.repeat(5 - Math.floor(store.rating)) : '';

        // Custom emoji marker
        const customIcon = L.divIcon({
          html: `
            <div style="
              background: white;
              border: 3px solid ${color};
              border-radius: 50%;
              width: 42px; height: 42px;
              display: flex; align-items: center; justify-content: center;
              font-size: 20px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.2);
              cursor: pointer;
              transition: transform 0.2s;
            ">${icon}</div>
            <div style="
              width: 0; height: 0;
              border-left: 7px solid transparent;
              border-right: 7px solid transparent;
              border-top: 10px solid ${color};
              margin: -2px auto 0;
              width: fit-content;
            "></div>
          `,
          className: '',
          iconSize: [42, 54],
          iconAnchor: [21, 54],
          popupAnchor: [0, -58],
        });

        const marker = L.marker([store.lat!, store.lng!], { icon: customIcon });

        const popup = L.popup({ maxWidth: 260, className: 'food-popup' }).setContent(`
          <div style="font-family: 'Be Vietnam Pro', sans-serif; padding: 4px;">
            <div style="font-size:15px; font-weight:700; margin-bottom:4px;">${store.name}</div>
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px;">
              <span style="font-size:11px; font-weight:700; padding:2px 9px; border-radius:20px; background:${color}20; color:${color}; text-transform:uppercase;">${store.status}</span>
              <span style="font-size:12px; color:#64748b;">${icon} ${store.type}</span>
            </div>
            <div style="font-size:12px; color:#64748b; margin-bottom:3px;">📍 ${store.address}</div>
            ${store.hours ? `<div style="font-size:12px; color:#64748b; margin-bottom:3px;">🕐 ${store.hours}</div>` : ''}
            ${store.price > 0 ? `<div style="font-size:12px; color:#64748b; margin-bottom:6px;">💰 ~${store.price}k / người</div>` : ''}
            ${store.rating > 0 ? `<div style="font-size:12px; color:#f59e0b; margin-bottom:8px;">${stars} <span style="color:#1e293b; font-weight:600;">${store.rating}</span> <span style="color:#64748b;">(${store.reviews} đánh giá)</span></div>` : ''}
            <button onclick="window.__editStore(${store.id})" style="width:100%; padding:7px; border-radius:8px; border:none; background:#005db6; color:white; font-size:12px; font-weight:700; cursor:pointer;">✏️ Chỉnh sửa</button>
          </div>
        `);

        marker.bindPopup(popup);
        if (mapInstanceRef.current) {
          marker.addTo(mapInstanceRef.current);
        }
        markersRef.current.push(marker);
      });

      // Fit map to markers if any
      if (validStores.length > 0 && mapInstanceRef.current) {
        const group = L.featureGroup(markersRef.current);
        mapInstanceRef.current.fitBounds(group.getBounds().pad(0.15));
      }
    });

    // Expose edit handler globally for popup button
    (window as Window & { __editStore?: (id: number) => void }).__editStore = (id: number) => {
      const store = stores.find(s => s.id === id);
      if (store) onEdit(store);
    };

    return () => {
      delete (window as Window & { __editStore?: (id: number) => void }).__editStore;
    };
  }, [stores, onEdit]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />
      <style>{`
        .food-popup .leaflet-popup-content-wrapper {
          border-radius: 14px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
          padding: 0;
        }
        .food-popup .leaflet-popup-content {
          margin: 14px 16px;
        }
        .food-popup .leaflet-popup-tip {
          background: white;
        }
      `}</style>
      <div
        ref={mapRef}
        style={{ width: '100%', height: '100%', borderRadius: 14, zIndex: 1 }}
      />
    </>
  );
}