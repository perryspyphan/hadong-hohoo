import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import type { RowDataPacket } from 'mysql2';

interface Store extends RowDataPacket {
  id: number; name: string; type: string; status: string;
  address: string; district: string; phone: string; hours: string;
  price: number; rating: number; reviews: number; notes: string;
  lat: number | null; lng: number | null;
}

interface StoreBody {
  name: string; type: string; status: string; address: string;
  district: string; phone: string; hours: string;
  price: number; rating: number; reviews: number; notes: string;
  lat?: number | null; lng?: number | null;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json() as StoreBody;
  const { name, type, status, address, district, phone, hours, price, rating, reviews, notes, lat, lng } = body;

  await pool.query(
    'UPDATE stores SET name=?,type=?,status=?,address=?,district=?,phone=?,hours=?,price=?,rating=?,reviews=?,notes=?,lat=?,lng=? WHERE id=?',
    [name, type, status, address, district, phone, hours, price||0, rating||0, reviews||0, notes, lat||null, lng||null, id]
  );

  const [rows] = await pool.query<Store[]>('SELECT * FROM stores WHERE id = ?', [id]);
  return NextResponse.json({ ...rows[0] });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await pool.query('DELETE FROM stores WHERE id = ?', [id]);
  return NextResponse.json({ success: true });
}