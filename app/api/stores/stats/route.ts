import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import type { RowDataPacket } from 'mysql2';

interface Storetotals extends RowDataPacket {
  total: number;
  open: number;
  closed: number;
  planning: number;
  avg_rating: number;
  districts: number;
}

interface TypeCount extends RowDataPacket {
  type: string;
  count: number;
}

interface DistrictRow extends RowDataPacket {
  district: string;
}

export async function GET() {
  const [[totals]] = await pool.query<Storetotals[]>(`
    SELECT
      COUNT(*) as total,
      SUM(status='Đang mở') as open,
      SUM(status='Đóng cửa') as closed,
      SUM(status='Sắp mở') as planning,
      ROUND(AVG(CASE WHEN rating > 0 THEN rating END), 1) as avg_rating,
      COUNT(DISTINCT district) as districts
    FROM stores
  `);

  const [typeCounts] = await pool.query<TypeCount[]>('SELECT type, COUNT(*) as count FROM stores GROUP BY type');
  const [districtList] = await pool.query<DistrictRow[]>('SELECT DISTINCT district FROM stores WHERE district != "" ORDER BY district');

  return NextResponse.json({
    ...totals,
    typeCounts,
    districts: districtList.map(r => r.district),
  });
}