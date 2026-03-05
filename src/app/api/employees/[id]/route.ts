import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);

  if (!employee) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  }

  return NextResponse.json(employee);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { name, country } = body;

  if (!name || !country) {
    return NextResponse.json({ error: 'Name and country are required' }, { status: 400 });
  }

  const validCountries = ['USA', 'Netherlands', 'Colombia'];
  if (!validCountries.includes(country)) {
    return NextResponse.json({ error: 'Invalid country' }, { status: 400 });
  }

  const db = getDb();
  const result = db.prepare('UPDATE employees SET name = ?, country = ? WHERE id = ?').run(name, country, id);

  if (result.changes === 0) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  }

  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
  return NextResponse.json(employee);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  // Cascading delete handles PTO records automatically
  const result = db.prepare('DELETE FROM employees WHERE id = ?').run(id);

  if (result.changes === 0) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
