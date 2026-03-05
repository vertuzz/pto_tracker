import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { countBusinessDays, type Country } from '@/lib/holidays';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const record = db.prepare(`
    SELECT p.*, e.name as employee_name, e.country as employee_country
    FROM pto_records p
    JOIN employees e ON p.employee_id = e.id
    WHERE p.id = ?
  `).get(id);

  if (!record) {
    return NextResponse.json({ error: 'PTO record not found' }, { status: 404 });
  }

  return NextResponse.json(record);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { start_date, end_date, leave_type, notes } = body;

  if (!start_date || !end_date || !leave_type) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (start_date > end_date) {
    return NextResponse.json({ error: 'Start date must be before or equal to end date' }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`
    SELECT p.employee_id, e.country
    FROM pto_records p
    JOIN employees e ON p.employee_id = e.id
    WHERE p.id = ?
  `).get(id) as { employee_id: number; country: Country } | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'PTO record not found' }, { status: 404 });
  }

  const businessDays = countBusinessDays(start_date, end_date, existing.country);

  db.prepare(
    'UPDATE pto_records SET start_date = ?, end_date = ?, leave_type = ?, notes = ?, business_days = ? WHERE id = ?'
  ).run(start_date, end_date, leave_type, notes || '', businessDays, id);

  const record = db.prepare(`
    SELECT p.*, e.name as employee_name, e.country as employee_country
    FROM pto_records p
    JOIN employees e ON p.employee_id = e.id
    WHERE p.id = ?
  `).get(id);

  return NextResponse.json(record);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const result = db.prepare('DELETE FROM pto_records WHERE id = ?').run(id);

  if (result.changes === 0) {
    return NextResponse.json({ error: 'PTO record not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
