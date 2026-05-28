import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'database.json');

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  
  try {
    if (!fs.existsSync(DB_PATH)) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }
    
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    const user = db.users.find(u => u.id === userId);
    
    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }
    
    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username
      }
    });
  } catch (err) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
}
