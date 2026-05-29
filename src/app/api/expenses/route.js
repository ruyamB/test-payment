import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LocalDB } from '@/lib/localDb';
import { parseExpense } from '@/lib/nlpParser';

export async function GET(request) {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const user = LocalDB.users.getById(userId);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!user.role) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
  }
  
  const { searchParams } = new URL(request.url);
  const monthId = searchParams.get('monthId');
  
  if (!monthId) {
    return NextResponse.json({ error: 'Month ID is required' }, { status: 400 });
  }
  
  try {
    const expenses = LocalDB.expenses.getExpenses(userId, monthId);
    return NextResponse.json({ expenses });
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
  
  const user = LocalDB.users.getById(userId);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!user.role) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
  }
  
  try {
    const { monthId, rawText, manualAmount, manualCategory, manualDescription, date } = await request.json();
    
    if (!monthId) {
      return NextResponse.json({ error: 'Month ID is required' }, { status: 400 });
    }
    
    let amount = 0;
    let category = 'Others';
    let description = 'Expense';
    let type = 'Out';
    
    if (rawText) {
      // Parse using NLP
      const parsed = parseExpense(rawText);
      amount = parsed.amount;
      category = parsed.category;
      description = parsed.description;
      type = parsed.type || 'Out';
    }
    
    // Apply manual overrides if present
    if (manualAmount !== undefined && manualAmount !== '') {
      amount = parseFloat(manualAmount) || 0;
    }
    if (manualCategory) {
      category = manualCategory;
    }
    if (manualDescription) {
      description = manualDescription.trim();
    }
    
    // Always use Indian Standard Time (IST) for date creation and formatting
    let finalDate = date;
    if (!finalDate) {
      // Get current date-time exactly in IST
      finalDate = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })).toISOString();
    } else {
      // Force selected date string (YYYY-MM-DD) to parse exactly inside the +05:30 timezone
      finalDate = new Date(date + "T12:00:00+05:30").toISOString();
    }

    const expense = LocalDB.expenses.addExpense(userId, monthId, {
      amount,
      category,
      description,
      date: finalDate,
      type
    });
    
    return NextResponse.json({ success: true, expense });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const user = LocalDB.users.getById(userId);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!user.role) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
  }
  
  const { searchParams } = new URL(request.url);
  const expenseId = searchParams.get('id');
  
  if (!expenseId) {
    return NextResponse.json({ error: 'Expense ID is required' }, { status: 400 });
  }
  
  try {
    LocalDB.expenses.deleteExpense(userId, expenseId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
