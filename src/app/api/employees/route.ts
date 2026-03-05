import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const employees = db.prepare('SELECT * FROM employees ORDER BY name').all();
  return NextResponse.json(employees);
}

export async function POST(request: NextRequest) {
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
  const result = db.prepare('INSERT INTO employees (name, country) VALUES (?, ?)').run(name, country);

  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(employee, { status: 201 });
}
