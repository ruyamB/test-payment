import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';

export async function POST(request) {
  try {
    const { username, password } = await request.json();
    
    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }
    
    const user = await LocalDB.users.register(username, password);
    
    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('userId', user.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/'
    });
    
    return NextResponse.json({ success: true, user });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'An error occurred during registration' },
      { status: 400 }
    );
  }
}
