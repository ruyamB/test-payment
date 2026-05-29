import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';

export async function POST(request) {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  try {
    const { couponCode, tier } = await request.json();
    
    if (couponCode) {
      const cleanCoupon = couponCode.trim().toUpperCase();
      
      if (cleanCoupon === 'TESTER') {
        const user = await LocalDB.users.assignRole(userId, 'Tester');
        return NextResponse.json({ success: true, user });
      } else if (cleanCoupon === 'GODMODE') {
        const user = await LocalDB.users.assignRole(userId, 'Admin');
        return NextResponse.json({ success: true, user });
      } else if (cleanCoupon === 'FIRSTDATE') {
        const user = await LocalDB.users.assignRole(userId, 'Temp');
        return NextResponse.json({ success: true, user });
      } else {
        return NextResponse.json({ error: 'Invalid coupon code' }, { status: 400 });
      }
    }
    
    if (tier) {
      const cleanTier = tier.trim().toUpperCase();
      const validTiers = ['FLING', 'FWB', 'SNSP', 'SERIOUS'];
      if (!validTiers.includes(cleanTier)) {
        return NextResponse.json({ error: 'Invalid subscription tier' }, { status: 400 });
      }
      
      // Assign the corresponding role in LocalDB
      const user = await LocalDB.users.assignRole(userId, cleanTier);
      return NextResponse.json({ success: true, user });
    }
    
    return NextResponse.json({ error: 'Tier or Coupon Code is required' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Subscription failed' }, { status: 400 });
  }
}
