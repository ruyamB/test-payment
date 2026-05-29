import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';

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
    const { title, description, category } = await request.json();
    
    if (!title || !title.trim() || !description || !description.trim()) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }
    
    const report = await LocalDB.reports.createReport(userId, { title, description, category });
    return NextResponse.json({ success: true, report });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
