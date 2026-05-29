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
  
  try {
    const { monthId, rawText, manualAmount, manualCategory, manualDescription, date } = await request.json();
    
    if (!monthId) {
      return NextResponse.json({ error: 'Month ID is required' }, { status: 400 });
    }
    
    let amount = 0;
    let category = 'Others';
    let description = 'Expense';
    let type = 'expense';
    
    if (rawText) {
      // Parse using NLP
      const parsed = parseExpense(rawText);
      amount = parsed.amount;
      category = parsed.category;
      description = parsed.description;
      type = parsed.type || 'expense';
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
    
    const expense = LocalDB.expenses.addExpense(userId, monthId, {
      amount,
      category,
      description,
      type,
      date: date || new Date().toISOString()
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
