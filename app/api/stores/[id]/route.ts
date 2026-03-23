import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, type, status, address, district, phone, hours,
            price, rating, reviews, notes, lat, lng, image_url } = body;

    await pool.query(
      `UPDATE stores SET 
        name=?, type=?, status=?, address=?, district=?, phone=?,
        hours=?, price=?, rating=?, reviews=?, notes=?,
        lat=?, lng=?, image_url=?
       WHERE id=?`,
      [name, type, status, address, district, phone, hours,
       price||0, rating||0, reviews||0, notes,
       lat||null, lng||null, image_url||null, id]
    );

    const [rows]: any = await pool.query('SELECT * FROM stores WHERE id=?', [id]);
    return NextResponse.json(rows[0]);
  } catch (error: any) {
    console.error('PUT error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await pool.query('DELETE FROM stores WHERE id=?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}