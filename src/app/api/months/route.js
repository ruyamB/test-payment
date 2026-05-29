import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const user = await LocalDB.users.getById(userId);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!user.role) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
  }
  
  try {
    const months = await LocalDB.months.getMonths(userId);
    return NextResponse.json({ months });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const user = await LocalDB.users.getById(userId);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!user.role) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
  }
  
  try {
    const { name } = await request.json();
    if (!name) {
      return NextResponse.json({ error: 'Month name is required' }, { status: 400 });
    }
    
    const month = await LocalDB.months.createMonth(userId, name);
    return NextResponse.json({ success: true, month });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
