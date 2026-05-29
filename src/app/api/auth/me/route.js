import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  
  try {
    const user = await LocalDB.users.getById(userId);
    
    if (!user) {
      // Cookie exists but user was not found or expired and was deleted! Clear session cookie.
      cookieStore.delete('userId');
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }
    
    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        subscriptionActivatedAt: user.subscriptionActivatedAt,
        roleExpiry: user.roleExpiry
      }
    });
  } catch (err) {
    cookieStore.delete('userId');
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
}
