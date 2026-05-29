export function parseExpense(text) {
  if (!text || typeof text !== 'string') {
    return {
      amount: 0,
      category: 'Others',
      description: 'Expense',
      type: 'expense'
    };
  }

  const cleanedText = text.trim();
  const lowerText = cleanedText.toLowerCase();

  // Detect income/cash-in via "+" prefix (e.g. "+500", "+ ₹1500", "+salary 5000")
  const incomeRegex = /^\+\s*/;
  const hasPlusPrefix = incomeRegex.test(cleanedText);
  // Strip the leading "+" so the rest of the parser works normally
  const textForParsing = hasPlusPrefix ? cleanedText.replace(incomeRegex, '') : cleanedText;
  const lowerTextForParsing = textForParsing.toLowerCase();

  // Also detect income via keywords (e.g. "gave 500", "donated 1000")
  // BUT if preceded by "i" (e.g. "i gave", "i donated"), it's cash OUT (expense)
  const incomeKeywords = ['gave', 'return', 'gifted', 'donated'];
  const hasIncomeKeyword = incomeKeywords.some(kw => {
    const kwRegex = new RegExp(`\\b${kw}\\b`, 'i');
    if (!kwRegex.test(lowerTextForParsing)) return false;
    // Check if preceded by "i " — that makes it an expense
    const selfRegex = new RegExp(`\\bi\\s+${kw}\\b`, 'i');
    return !selfRegex.test(lowerTextForParsing);
  });
  const isIncome = hasPlusPrefix || hasIncomeKeyword;

  // 1. EXTRACT AMOUNT
  let amount = 0;
  let matchedAmountText = '';

  // Regex 1: Explicit currency symbol + number (e.g. $50, ₹1500, Rs. 200, rs 400)
  const prefixRegex = /(?:\$|rs\.?|inr|₹|€|£|¥)\s*(\d+(?:\.\d+)?)/i;
  // Regex 2: Number + explicit currency symbol/word (e.g. 50$, 50 bucks, 50 rupees, 120 dollars, 30eur)
  const suffixRegex = /(\d+(?:\.\d+)?)\s*(?:\$|rs\.?|inr|₹|€|£|¥|bucks|dollars|rupees|rupee|bucks|eur|euro|euros|pounds|gbp)/i;
  // Regex 3: Just any number (e.g. "lunch 50", "rent 1500")
  const genericNumberRegex = /(\d+(?:\.\d+)?)/g;

  let prefixMatch = textForParsing.match(prefixRegex);
  let suffixMatch = textForParsing.match(suffixRegex);

  if (prefixMatch) {
    amount = parseFloat(prefixMatch[1]);
    matchedAmountText = prefixMatch[0];
  } else if (suffixMatch) {
    amount = parseFloat(suffixMatch[1]);
    matchedAmountText = suffixMatch[0];
  } else {
    // If no explicit currency pattern is matched, look for raw numbers.
    // We want to avoid choosing dates or years (like 2026, 26, 2024).
    const allNumbers = [];
    let match;
    while ((match = genericNumberRegex.exec(textForParsing)) !== null) {
      const val = parseFloat(match[1]);
      const index = match.index;

      // Heuristic: check if this number is likely a year (e.g., 2020-2030)
      const isLikelyYear = val >= 2020 && val <= 2035;

      // Heuristic: check if preceded by month keywords (e.g., "may 26", "jun 15")
      const contextBefore = lowerTextForParsing.substring(Math.max(0, index - 10), index);
      const isLikelyDate = /jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(contextBefore) && val <= 31;

      if (!isLikelyYear && !isLikelyDate) {
        allNumbers.push({ val, text: match[1] });
      }
    }

    if (allNumbers.length > 0) {
      // Pick the first valid number that is not a date/year
      amount = allNumbers[0].val;
      matchedAmountText = allNumbers[0].text;
    }
  }

  // 2. EXTRACT CATEGORY
  const categories = {
    Food: ['lunch', 'dinner', 'breakfast', 'eat', 'eating', 'mcdonalds', 'mcdonald', 'burger', 'pizza', 'coffee', 'starbucks', 'cafe', 'restaurant', 'food', 'grocery', 'groceries', 'snack', 'snacks', 'tea', 'subway', 'kfc', 'swiggy', 'zomato', 'bakery', 'sweets'],
    Utilities: ['rent', 'electricity', 'electric', 'power', 'water', 'gas', 'bill', 'utility', 'utilities', 'internet', 'wifi', 'broadband', 'phone', 'mobile', 'recharge', 'wifi', 'tv', 'cable'],
    Shopping: ['clothes', 'clothing', 'shirt', 't-shirt', 'dress', 'shoes', 'sneaker', 'sneakers', 'shopping', 'bought', 'amazon', 'ebay', 'flipkart', 'gift', 'bag', 'watch', 'jeans', 'jacket', 'gadget', 'phone', 'laptop'],
    Transportation: ['uber', 'ola', 'cab', 'taxi', 'ride', 'bus', 'train', 'flight', 'ticket', 'travel', 'fuel', 'petrol', 'diesel', 'metro', 'toll', 'parking', 'commute'],
    Entertainment: ['movie', 'cinema', 'netflix', 'spotify', 'show', 'concert', 'game', 'gaming', 'party', 'club', 'beer', 'bar', 'pub', 'drinks', 'subscription', 'lounge', 'theatre', 'fun'],
    Person: ['Friend', 'Company', 'Boss', 'Cousin'],
    Health: ['doctor', 'medicine', 'hospital', 'dentist', 'gym', 'workout', 'health', 'fitness', 'yoga', 'pharmacy', 'clinic', 'medical', 'pills']
  };

  let category = 'Others';
  let categoryKeyword = '';

  for (const [catName, keywords] of Object.entries(categories)) {
    for (const keyword of keywords) {
      // Match keywords as whole words or clear substrings
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerTextForParsing)) {
        category = catName;
        categoryKeyword = keyword;
        break;
      }
    }
    if (category !== 'Others') break;
  }

  // 3. EXTRACT DESCRIPTION
  // Clean description by removing:
  // - the matched amount text
  // - currency helper words: dollars, bucks, rupees, rs, inr, cents
  // - noise action words: spent, paid, bought, for, on, at, to, my, a, an, the, in, of, spent, buy, purchase
  let description = textForParsing;

  if (matchedAmountText) {
    description = description.replace(matchedAmountText, '');
  }

  // Remove noise terms (case-insensitive)
  const noiseTerms = [
    '\\bdollars?\\b', '\\bbucks?\\b', '\\brupees?\\b', '\\brs\\b', '\\binr\\b',
    '\\bspent\\b', '\\bpaid\\b', '\\bbought\\b', '\\bfor\\b', '\\bon\\b',
    '\\bat\\b', '\\bto\\b', '\\bmy\\b', '\\ba\\b', '\\ban\\b', '\\bthe\\b',
    '\\bin\\b', '\\bof\\b', '\\bbuy\\b', '\\bpurchase\\b', '\\bgave\\b'
  ];

  noiseTerms.forEach(term => {
    const regex = new RegExp(term, 'gi');
    description = description.replace(regex, '');
  });

  // Strip any remaining literal currency symbols
  description = description.replace(/[\$₹€£¥]/g, '');

  // Clean double spaces, punctuation, and leading/trailing spaces
  description = description
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Format Description
  if (description) {
    // Capitalize first letter
    description = description.charAt(0).toUpperCase() + description.slice(1);
  } else {
    // Fallback description if everything got parsed out
    description = category !== 'Others'
      ? `${category} ${isIncome ? 'Income' : 'Expense'}`
      : `Unspecified ${isIncome ? 'Income' : 'Expense'}`;
  }

  return {
    amount,
    category,
    description,
    type: isIncome ? 'income' : 'expense'
  };
}
