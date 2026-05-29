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
    const users = await LocalDB.users.getAllUsers();
    return NextResponse.json({ success: true, users });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!await checkAdminAccess(userId)) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
  }
  
  try {
    const { searchParams } = new URL(request.url);
    const targetUserId = searchParams.get('id');
    
    if (!targetUserId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    
    if (targetUserId === userId) {
      return NextResponse.json({ error: 'You cannot delete your own admin account!' }, { status: 400 });
    }
    
    await LocalDB.users.deleteUser(targetUserId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
