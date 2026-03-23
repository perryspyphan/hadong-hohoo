import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';

interface Store extends RowDataPacket {
  id: number; name: string; type: string; status: string;
  address: string; district: string; phone: string; hours: string;
  price: number; rating: number; reviews: number; notes: string;
  lat: number | null; lng: number | null;
}

// GET: Lấy danh sách cửa hàng (với filter)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const type = searchParams.get('type') || '';
  const district = searchParams.get('district') || '';
  const sort = searchParams.get('sort') || 'name';

  let query = 'SELECT * FROM stores WHERE 1=1';
  const params: (string | number)[] = [];

  if (search) {
    query += ' AND (name LIKE ? OR address LIKE ? OR type LIKE ? OR notes LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s, s);
  }
  if (status) { query += ' AND status = ?'; params.push(status); }
  if (type) { query += ' AND type = ?'; params.push(type); }
  if (district) { query += ' AND district = ?'; params.push(district); }

  const sortMap: Record<string, string> = {
    name: 'name ASC',
    rating: 'rating DESC',
    reviews: 'reviews DESC',
    newest: 'id DESC',
  };
  query += ` ORDER BY ${sortMap[sort] || 'name ASC'}`;

  const [rows] = await pool.query<Store[]>(query, params);
  return NextResponse.json(rows);
}

// POST: Thêm cửa hàng mới
export async function POST(req: NextRequest) {
  const body = await req.json() as {
    name: string; type: string; status: string; address: string;
    district: string; phone: string; hours: string;
    price: number; rating: number; reviews: number; notes: string;
    lat?: number | null; lng?: number | null;
  };

  const { name, type, status, address, district, phone, hours, price, rating, reviews, notes, lat, lng } = body;
  if (!name || !address) return NextResponse.json({ error: 'Thiếu thông tin bắt buộc' }, { status: 400 });

  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO stores (name,type,status,address,district,phone,hours,price,rating,reviews,notes,lat,lng) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [name, type, status, address, district, phone, hours, price||0, rating||0, reviews||0, notes, lat||null, lng||null]
  );
  const [rows] = await pool.query<Store[]>('SELECT * FROM stores WHERE id = ?', [result.insertId]);
  return NextResponse.json(rows[0], { status: 201 });
}