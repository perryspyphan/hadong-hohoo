'use client';
import { useState, useEffect, useCallback, lazy, Suspense } from 'react';

const MapView = lazy(() => import('./components/MapView'));

const CATEGORIES: Record<string, { icon: string; cls: string }> = {
  'Phở': { icon: '🍜', cls: 'bg-orange-50' },
  'Bún': { icon: '🍝', cls: 'bg-blue-50' },
  'Cơm': { icon: '🍚', cls: 'bg-green-50' },
  'Bánh mì / Bánh': { icon: '🥖', cls: 'bg-pink-50' },
  'Lẩu': { icon: '🫕', cls: 'bg-purple-50' },
  'Nướng / BBQ': { icon: '🍖', cls: 'bg-red-50' },
  'Hải sản': { icon: '🦐', cls: 'bg-indigo-50' },
  'Chay': { icon: '🥗', cls: 'bg-lime-50' },
  'Fast food': { icon: '🍔', cls: 'bg-yellow-50' },
  'Cà phê': { icon: '☕', cls: 'bg-amber-50' },
  'Khác': { icon: '🍽️', cls: '' },
};

interface Store {
  id: number; name: string; type: string; status: string;
  address: string; district: string; phone: string; hours: string;
  price: number; rating: number; reviews: number; notes: string;
  lat?: number; lng?: number; image_url?: string;
}

interface Stats {
  total: number; open: number; closed: number; planning: number;
  avg_rating: number; districts: string[];
  typeCounts: { type: string; count: number }[];
}

const emptyForm = {
  name: '', type: 'Phở', status: 'Đang mở', address: '',
  district: '', phone: '', hours: '', price: '', rating: '',
  reviews: '', notes: '', lat: '', lng: '', image_url: ''
};

const statusStyle = (s: string): React.CSSProperties => ({
  background: s === 'Đang mở' ? '#dcfce7' : s === 'Đóng cửa' ? '#fee2e2' : '#fef9c3',
  color: s === 'Đang mở' ? '#16a34a' : s === 'Đóng cửa' ? '#dc2626' : '#d97706',
  fontSize: 10, fontWeight: 700, padding: '3px 10px',
  borderRadius: 20, textTransform: 'uppercase' as const,
  display: 'inline-block',
});

const catBg: Record<string, string> = {
  'bg-orange-50': '#fff7ed', 'bg-blue-50': '#eff6ff', 'bg-green-50': '#f0fdf4',
  'bg-pink-50': '#fdf2f8', 'bg-purple-50': '#faf5ff', 'bg-red-50': '#fff1f2',
  'bg-indigo-50': '#eef2ff', 'bg-lime-50': '#f7fee7', 'bg-yellow-50': '#fefce8',
  'bg-amber-50': '#fffbeb',
};

export default function Home() {
  const [stores, setStores] = useState<Store[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [view, setView] = useState<'grid' | 'list' | 'map'>('grid');
  const [search, setSearch] = useState('');
  const [activeStatus, setActiveStatus] = useState('all');
  const [activeType, setActiveType] = useState('all');
  const [district, setDistrict] = useState('');
  const [sort, setSort] = useState('name');
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [imageTab, setImageTab] = useState<'url' | 'file'>('url');

  const showToast = (msg: string, type = '') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stores/stats');
      setStats(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ search, sort });
      if (activeStatus !== 'all') p.set('status', activeStatus);
      if (activeType !== 'all') p.set('type', activeType);
      if (district) p.set('district', district);
      const res = await fetch(`/api/stores?${p}`);
      setStores(await res.json());
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [search, sort, activeStatus, activeType, district]);

  useEffect(() => {
    fetchStores();
    fetchStats();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, sort, activeStatus, activeType, district]);

  const openAdd = () => {
    setEditId(null);
    setForm({ ...emptyForm });
    setImageTab('url');
    setModal(true);
  };

  const openEdit = (s: Store) => {
    setEditId(s.id);
    setForm({
      name: s.name, type: s.type, status: s.status, address: s.address,
      district: s.district || '', phone: s.phone || '', hours: s.hours || '',
      price: String(s.price || ''), rating: String(s.rating || ''),
      reviews: String(s.reviews || ''), notes: s.notes || '',
      lat: String(s.lat || ''), lng: String(s.lng || ''),
      image_url: s.image_url || '',
    });
    setImageTab(s.image_url?.startsWith('data:') ? 'file' : 'url');
    setModal(true);
  };

  // ✅ Resize ảnh trước khi lưu
  const handleImageUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      showToast('Ảnh tối đa 5MB!', 'error');
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 800, maxH = 600;
      let w = img.width, h = img.height;
      if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
      if (h > maxH) { w = Math.round(w * maxH / h); h = maxH; }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
      const resized = canvas.toDataURL('image/jpeg', 0.75);
      setForm(v => ({ ...v, image_url: resized }));
      URL.revokeObjectURL(url);
      showToast('✅ Ảnh đã chọn!', 'success');
    };
    img.src = url;
  };

  const saveStore = async () => {
    if (!form.name || !form.address) {
      showToast('Vui lòng điền tên và địa chỉ!', 'error');
      return;
    }
    const body = {
      ...form,
      price: Number(form.price) || 0,
      rating: parseFloat(form.rating) || 0,
      reviews: Number(form.reviews) || 0,
      lat: form.lat ? parseFloat(form.lat) : null,
      lng: form.lng ? parseFloat(form.lng) : null,
    };
    const res = await fetch(editId ? `/api/stores/${editId}` : '/api/stores', {
      method: editId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setModal(false);
      showToast(editId ? '✅ Đã cập nhật!' : '✅ Đã thêm mới!', 'success');
      fetchStores(); fetchStats();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast('❌ ' + (err.error || 'Có lỗi xảy ra!'), 'error');
    }
  };

  const deleteStore = async (id: number) => {
    if (!confirm('Xóa cửa hàng này?')) return;
    await fetch(`/api/stores/${id}`, { method: 'DELETE' });
    showToast('🗑️ Đã xóa', '');
    fetchStores(); fetchStats();
  };

  const getCat = (type: string) => CATEGORIES[type] || CATEGORIES['Khác'];
  const stars = (r: number) => {
    if (!r) return '☆☆☆☆☆';
    let s = '';
    for (let i = 1; i <= 5; i++) s += i <= Math.floor(r) ? '★' : '☆';
    return s;
  };

  const storesWithCoords = stores.filter(s => s.lat && s.lng);

  return (
    <div style={{ fontFamily: 'Be Vietnam Pro, sans-serif', background: '#f7f9fb', minHeight: '100vh' }}>
      <header style={{ background: '#005db6', color: 'white', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 2px 16px rgba(0,93,182,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22 }}>🍜</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: -0.3 }}>Ha Dong Food DB</div>
            <div style={{ fontSize: 10, opacity: 0.75, letterSpacing: 1, textTransform: 'uppercase' }}>Quản lý cơ sở dữ liệu</div>
          </div>
        </div>
        <button onClick={openAdd} style={{ background: 'white', color: '#005db6', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
          + Thêm cửa hàng
        </button>
      </header>

      <div style={{ display: 'flex', minHeight: 'calc(100vh - 64px)' }}>
        <aside style={{ width: 260, flexShrink: 0, background: 'white', borderRight: '1px solid #e2e8f0', padding: '1.5rem 1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#64748b', marginBottom: 8 }}>Tổng quan</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { num: stats?.total ?? 0, label: 'Cửa hàng', color: '#005db6' },
                { num: stats?.open ?? 0, label: 'Đang mở', color: '#16a34a' },
                { num: stats?.avg_rating ?? '-', label: 'Đánh giá TB', color: '#d97706' },
                { num: stats?.districts?.length ?? 0, label: 'Phường/khu', color: '#0891b2' },
              ].map(({ num, label, color }) => (
                <div key={label} style={{ background: '#f1f5f9', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color }}>{num}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {view === 'map' && (
            <div style={{ background: '#eff6ff', borderRadius: 10, padding: '12px', border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#005db6', marginBottom: 4 }}>🗺️ Chế độ bản đồ</div>
              <div style={{ fontSize: 12, color: '#1e40af' }}><b>{storesWithCoords.length}</b> / {stores.length} cửa hàng có tọa độ</div>
            </div>
          )}

          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#64748b', marginBottom: 8 }}>Loại ẩm thực</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {[
                { type: 'all', icon: '🍽️', label: 'Tất cả', count: stats?.total ?? 0 },
                ...(stats?.typeCounts ?? []).map(t => ({ type: t.type, icon: getCat(t.type).icon, label: t.type, count: t.count }))
              ].map(({ type, icon, label, count }) => (
                <button key={type} onClick={() => setActiveType(type)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 8, fontSize: 14, cursor: 'pointer', border: 'none', background: activeType === type ? '#eff6ff' : 'transparent', color: activeType === type ? '#005db6' : '#1e293b', fontWeight: activeType === type ? 600 : 400 }}>
                  <span style={{ width: 20, textAlign: 'center' }}>{icon}</span> {label}
                  <span style={{ marginLeft: 'auto', fontSize: 11, background: activeType === type ? '#005db6' : '#f1f5f9', color: activeType === type ? 'white' : '#64748b', borderRadius: 20, padding: '2px 8px' }}>{count}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#64748b', marginBottom: 8 }}>Trạng thái</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {[
                { s: 'all', icon: '🏪', label: 'Tất cả', count: stats?.total ?? 0 },
                { s: 'Đang mở', icon: '✅', label: 'Đang mở', count: stats?.open ?? 0 },
                { s: 'Đóng cửa', icon: '🔴', label: 'Đóng cửa', count: stats?.closed ?? 0 },
                { s: 'Sắp mở', icon: '🟡', label: 'Sắp mở', count: stats?.planning ?? 0 },
              ].map(({ s, icon, label, count }) => (
                <button key={s} onClick={() => setActiveStatus(s)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 8, fontSize: 14, cursor: 'pointer', border: 'none', background: activeStatus === s ? '#eff6ff' : 'transparent', color: activeStatus === s ? '#005db6' : '#1e293b', fontWeight: activeStatus === s ? 600 : 400 }}>
                  <span style={{ width: 20, textAlign: 'center' }}>{icon}</span> {label}
                  <span style={{ marginLeft: 'auto', fontSize: 11, background: activeStatus === s ? '#005db6' : '#f1f5f9', color: activeStatus === s ? 'white' : '#64748b', borderRadius: 20, padding: '2px 8px' }}>{count}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <main style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>🔍</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tên, địa chỉ..." style={{ width: '100%', padding: '10px 14px 10px 38px', border: '1px solid #e2e8f0', borderRadius: 10, background: 'white', fontSize: 14, outline: 'none' }} />
            </div>
            <select value={district} onChange={e => setDistrict(e.target.value)} style={{ padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 10, background: 'white', fontSize: 14, cursor: 'pointer', outline: 'none' }}>
              <option value="">Tất cả phường</option>
              {stats?.districts?.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={sort} onChange={e => setSort(e.target.value)} style={{ padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 10, background: 'white', fontSize: 14, cursor: 'pointer', outline: 'none' }}>
              <option value="name">Tên A-Z</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="reviews">Nhiều đánh giá nhất</option>
              <option value="newest">Mới thêm nhất</option>
            </select>
            <div style={{ display: 'flex', gap: 4 }}>
              {([{ v: 'grid', icon: '⊞' }, { v: 'list', icon: '☰' }, { v: 'map', icon: '🗺️' }] as const).map(({ v, icon }) => (
                <button key={v} onClick={() => setView(v)} style={{ width: 36, height: 36, border: '1px solid #e2e8f0', borderRadius: 8, background: view === v ? '#005db6' : 'white', color: view === v ? 'white' : '#1e293b', cursor: 'pointer', fontSize: 14 }}>
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: 13, color: '#64748b', marginBottom: '1rem' }}>
            {loading ? 'Đang tải...' : view === 'map' ? `Hiển thị ${storesWithCoords.length} cửa hàng trên bản đồ` : `Hiển thị ${stores.length} cửa hàng`}
          </div>

          {view === 'map' && (
            <div style={{ height: 'calc(100vh - 220px)', borderRadius: 14, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              {storesWithCoords.length === 0 ? (
                <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#64748b', gap: 12 }}>
                  <div style={{ fontSize: 48 }}>🗺️</div>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>Chưa có cửa hàng nào có tọa độ</div>
                  <div style={{ background: '#eff6ff', borderRadius: 10, padding: '12px 18px', fontSize: 12, color: '#1e40af' }}>
                    💡 Hà Đông: lat = <b>20.9706</b>, lng = <b>105.7777</b>
                  </div>
                </div>
              ) : (
                <Suspense fallback={<div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Đang tải bản đồ...</div>}>
                  <MapView stores={storesWithCoords} onEdit={openEdit} />
                </Suspense>
              )}
            </div>
          )}

          {view !== 'map' && (
            <>
              {stores.length === 0 && !loading ? (
                <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
                  <div style={{ fontSize: 48 }}>🔍</div>
                  <p>Không tìm thấy cửa hàng phù hợp</p>
                </div>
              ) : view === 'grid' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                  {stores.map(s => {
                    const cat = getCat(s.type);
                    return (
                      <div key={s.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, overflow: 'hidden' }}>
                        <div style={{ height: 140, position: 'relative', overflow: 'hidden', background: catBg[cat.cls] || '#f8fafc' }}>
                          {s.image_url ? (
                            <img src={s.image_url} alt={s.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          ) : (
                            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>{cat.icon}</div>
                          )}
                          <span style={{ position: 'absolute', top: 10, right: 10, ...statusStyle(s.status) }}>{s.status}</span>
                        </div>
                        <div style={{ padding: '14px 16px 16px' }}>
                          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{s.name}</div>
                          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>{cat.icon} {s.type}</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div style={{ fontSize: 13, color: '#64748b' }}>📍 {s.address}</div>
                            {s.hours && <div style={{ fontSize: 13, color: '#64748b' }}>🕐 {s.hours}</div>}
                            {s.price > 0 && <div style={{ fontSize: 13, color: '#64748b' }}>💰 ~{s.price}k / người</div>}
                          </div>
                          {s.rating > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10 }}>
                              <span style={{ color: '#f59e0b' }}>{stars(s.rating)}</span>
                              <span style={{ fontWeight: 600, fontSize: 13 }}>{s.rating}</span>
                              <span style={{ fontSize: 11, color: '#64748b' }}>({s.reviews} đánh giá)</span>
                            </div>
                          )}
                          {s.lat && s.lng && <div style={{ fontSize: 11, color: '#0891b2', marginTop: 6 }}>📌 Có tọa độ bản đồ</div>}
                        </div>
                        <div style={{ padding: '10px 16px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: 8 }}>
                          <button onClick={() => openEdit(s)} style={{ flex: 1, padding: '7px 0', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'white' }}>✏️ Sửa</button>
                          <button onClick={() => deleteStore(s.id)} style={{ flex: 1, padding: '7px 0', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'white', color: '#dc2626' }}>🗑️ Xóa</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stores.map(s => {
                    const cat = getCat(s.type);
                    return (
                      <div key={s.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ width: 52, height: 52, borderRadius: 10, overflow: 'hidden', flexShrink: 0, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {s.image_url ? <img src={s.image_url} alt={s.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 26 }}>{cat.icon}</span>}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 15, fontWeight: 700 }}>{s.name}</div>
                          <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>{s.type} · {s.district || s.address}</div>
                          <div style={{ display: 'flex', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
                            {[s.address && `📍 ${s.address}`, s.hours && `🕐 ${s.hours}`, s.price && `💰 ~${s.price}k`, s.phone && `📞 ${s.phone}`].filter(Boolean).map((m, i) => (
                              <span key={i} style={{ fontSize: 12, color: '#64748b' }}>{m}</span>
                            ))}
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                          <span style={statusStyle(s.status)}>{s.status}</span>
                          {s.rating > 0 && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ color: '#f59e0b', fontSize: 12 }}>{stars(s.rating)}</span><span style={{ fontWeight: 600, fontSize: 13 }}>{s.rating}</span></div>}
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => openEdit(s)} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'white' }}>✏️ Sửa</button>
                            <button onClick={() => deleteStore(s.id)} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: 'white', color: '#dc2626' }}>🗑️</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* MODAL */}
      {modal && (
        <div onClick={e => { if (e.target === e.currentTarget) setModal(false); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', borderRadius: 18, width: 580, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 80px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{editId ? '✏️ Chỉnh sửa' : '➕ Thêm mới'}</div>
              <button onClick={() => setModal(false)} style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e2e8f0', background: 'none', cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>

            <div style={{ padding: '20px 24px' }}>
              {/* PREVIEW ẢNH */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>Ảnh cửa hàng</label>
                <div style={{ width: '100%', height: 180, borderRadius: 12, overflow: 'hidden', background: '#f1f5f9', border: '2px dashed #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10, position: 'relative' }}>
                  {form.image_url ? (
                    <>
                      <img src={form.image_url} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      <button onClick={() => setForm(v => ({ ...v, image_url: '' }))} style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', color: 'white', border: 'none', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                      <div style={{ fontSize: 40, marginBottom: 8 }}>🖼️</div>
                      <div style={{ fontSize: 13 }}>Chưa có ảnh</div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  {(['url', 'file'] as const).map(tab => (
                    <button key={tab} onClick={() => setImageTab(tab)} style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: '1px solid #e2e8f0', background: imageTab === tab ? '#005db6' : 'white', color: imageTab === tab ? 'white' : '#64748b', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      {tab === 'url' ? '🔗 Nhập URL' : '📁 Upload file'}
                    </button>
                  ))}
                </div>

                {imageTab === 'url' && (
                  <input type="text" placeholder="https://..." value={form.image_url}
                    onChange={e => setForm(v => ({ ...v, image_url: e.target.value }))}
                    style={{ width: '100%', padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
                )}

                {imageTab === 'file' && (
                  <div>
                    <input type="file" accept="image/*" id="img-upload" style={{ display: 'none' }}
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file);
                        e.target.value = '';
                      }}
                    />
                    <label htmlFor="img-upload" style={{ display: 'block', width: '100%', padding: '10px 0', border: '1px dashed #005db6', borderRadius: 10, textAlign: 'center', fontSize: 14, color: '#005db6', fontWeight: 600, cursor: 'pointer', background: '#eff6ff' }}>
                      📁 Chọn ảnh từ máy tính
                    </label>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6, textAlign: 'center' }}>JPG, PNG, WebP · Tự động resize về 800×600px · Tối đa 5MB</div>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {([
                  { id: 'name', label: 'Tên cửa hàng *', col: 'full', ph: 'Phở Hà Nội 1990' },
                  { id: 'address', label: 'Địa chỉ *', col: 'full', ph: '15 Quang Trung, Hà Đông' },
                  { id: 'district', label: 'Phường / Khu vực', ph: 'Quang Trung' },
                  { id: 'phone', label: 'Số điện thoại', ph: '024 xxxx xxxx' },
                  { id: 'hours', label: 'Giờ mở cửa', ph: '6:00 - 22:00' },
                  { id: 'price', label: 'Giá TB (k VND)', ph: '50', type: 'number' },
                  { id: 'rating', label: 'Đánh giá (1-5)', ph: '4.5', type: 'number' },
                  { id: 'reviews', label: 'Lượt đánh giá', ph: '120', type: 'number' },
                  { id: 'notes', label: 'Ghi chú', col: 'full', textarea: true, ph: 'Đặc điểm nổi bật...' },
                ] as { id: string; label: string; col?: string; ph: string; type?: string; textarea?: boolean }[]).map(f => (
                  <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, gridColumn: f.col === 'full' ? '1 / -1' : 'auto' }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase' }}>{f.label}</label>
                    {f.textarea ? (
                      <textarea value={(form as Record<string, string>)[f.id]} onChange={e => setForm(v => ({ ...v, [f.id]: e.target.value }))} placeholder={f.ph} style={{ padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, fontFamily: 'inherit', outline: 'none', minHeight: 80, resize: 'vertical' }} />
                    ) : (
                      <input type={f.type || 'text'} value={(form as Record<string, string>)[f.id]} onChange={e => setForm(v => ({ ...v, [f.id]: e.target.value }))} placeholder={f.ph} style={{ padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none' }} />
                    )}
                  </div>
                ))}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase' }}>Loại ẩm thực</label>
                  <select value={form.type} onChange={e => setForm(v => ({ ...v, type: e.target.value }))} style={{ padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', background: 'white' }}>
                    {Object.keys(CATEGORIES).map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase' }}>Trạng thái</label>
                  <select value={form.status} onChange={e => setForm(v => ({ ...v, status: e.target.value }))} style={{ padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', background: 'white' }}>
                    {['Đang mở', 'Đóng cửa', 'Sắp mở'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>

                <div style={{ gridColumn: '1 / -1', background: '#f0f9ff', borderRadius: 10, padding: '12px 14px', border: '1px solid #bae6fd' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0369a1', marginBottom: 10 }}>🗺️ Tọa độ bản đồ (tùy chọn)</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Vĩ độ (Latitude)</label>
                      <input type="number" step="any" value={form.lat} onChange={e => setForm(v => ({ ...v, lat: e.target.value }))} placeholder="VD: 20.9706" style={{ padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Kinh độ (Longitude)</label>
                      <input type="number" step="any" value={form.lng} onChange={e => setForm(v => ({ ...v, lng: e.target.value }))} placeholder="VD: 105.7777" style={{ padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none' }} />
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 8 }}>
                    💡 Mở <a href="https://maps.google.com" target="_blank" rel="noreferrer" style={{ color: '#005db6' }}>Google Maps</a> → Click chuột phải → Copy tọa độ
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '16px 24px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setModal(false)} style={{ padding: '10px 20px', borderRadius: 10, border: '1px solid #e2e8f0', background: 'none', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Hủy</button>
              <button onClick={saveStore} style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: '#005db6', color: 'white', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>💾 Lưu</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: toast.type === 'success' ? '#16a34a' : toast.type === 'error' ? '#dc2626' : '#1e293b', color: 'white', padding: '12px 20px', borderRadius: 12, fontSize: 14, fontWeight: 500, zIndex: 300, boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}