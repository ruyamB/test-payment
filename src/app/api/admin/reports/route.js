import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';

// Helper to check admin role
async function checkAdminAccess(userId) {
  if (!userId) return false;
  const user = await LocalDB.users.getById(userId);
  return user && user.role === 'Admin';
}

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!await checkAdminAccess(userId)) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }
  
  try {
    const reports = await LocalDB.reports.getAllReports();
    return NextResponse.json({ success: true, reports });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
