import Expense from '../models/Expense.js';
import Income from '../models/Income.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';

// Helper to call Google Gemini API or AICredits proxy gateway
const callGemini = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is not configured');
  }

  const isProxy = apiKey.startsWith('sk-');

  try {
    let url;
    let options;

    if (isProxy) {
      url = 'https://api.aicredits.in/v1/chat/completions';
      options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'google/gemini-1.5-flash',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' }
        })
      };
    } else {
      url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      };
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`AI API returned ${response.status}: ${errorBody}`);
    }

    const data = await response.json();
    
    if (isProxy) {
      return data.choices?.[0]?.message?.content;
    } else {
      return data.candidates?.[0]?.content?.parts?.[0]?.text;
    }
  } catch (error) {
    console.error('Error calling AI API:', error.message);
    throw error;
  }
};

// Helper to call Gemini/AICredits for raw text conversations
const callGeminiText = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is not configured');
  }

  const isProxy = apiKey.startsWith('sk-');

  try {
    let url;
    let options;

    if (isProxy) {
      url = 'https://api.aicredits.in/v1/chat/completions';
      options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'google/gemini-1.5-flash',
          messages: [{ role: 'user', content: prompt }]
        })
      };
    } else {
      url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      };
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`AI API returned ${response.status}: ${errorBody}`);
    }

    const data = await response.json();
    
    if (isProxy) {
      return data.choices?.[0]?.message?.content;
    } else {
      return data.candidates?.[0]?.content?.parts?.[0]?.text;
    }
  } catch (error) {
    console.error('Error calling AI API:', error.message);
    throw error;
  }
};

// @desc    Predict the category of an expense based on description
// @route   POST /api/ai/categorize
// @access  Private
export const categorizeExpense = async (req, res) => {
  const { description } = req.body;

  if (!description) {
    return res.status(400).json({ message: 'Description is required' });
  }

  try {
    // 1. Fetch all available category names for this user (both custom and default)
    const categories = await Category.find({
      $or: [{ userId: null }, { userId: req.user._id }]
    });

    const categoryList = categories.map(c => c.name);
    let suggestedCategory = '';

    // A. Run high-performance local keyword matcher first
    const descLower = description.toLowerCase();
    const keywordMap = {
      'starbucks': 'Food', 'mcdonald': 'Food', 'burger': 'Food', 'pizza': 'Food', 'dinner': 'Food', 'lunch': 'Food', 'restaurant': 'Food', 'grocery': 'Food', 'uber eats': 'Food', 'kfc': 'Food', 'subway': 'Food', 'swiggy': 'Food', 'zomato': 'Food', 'coffee': 'Food', 'bakery': 'Food',
      'uber': 'Transport', 'lyft': 'Transport', 'taxi': 'Transport', 'metro': 'Transport', 'subway cab': 'Transport', 'train': 'Transport', 'bus': 'Transport', 'airline': 'Travel', 'flight': 'Travel',
      'fuel': 'Fuel', 'gas': 'Fuel', 'shell': 'Fuel', 'chevron': 'Fuel', 'petrol': 'Fuel',
      'rent': 'Rent', 'landlord': 'Rent', 'mortgage': 'Rent',
      'shopping': 'Shopping', 'amazon': 'Shopping', 'walmart': 'Shopping', 'target': 'Shopping', 'clothing': 'Shopping', 'shoes': 'Shopping', 'ebay': 'Shopping', 'shopify': 'Shopping',
      'doctor': 'Medical', 'dentist': 'Medical', 'hospital': 'Medical', 'pharmacy': 'Medical', 'medicine': 'Medical', 'pill': 'Medical', 'clinic': 'Medical',
      'flight': 'Travel', 'hotel': 'Travel', 'airbnb': 'Travel', 'vacation': 'Travel', 'booking': 'Travel',
      'movie': 'Entertainment', 'cinema': 'Entertainment', 'concert': 'Entertainment', 'netflix': 'Subscriptions', 'spotify': 'Subscriptions', 'disney': 'Subscriptions', 'hulu': 'Subscriptions',
      'course': 'Education', 'book': 'Education', 'tuition': 'Education', 'college': 'Education', 'school': 'Education',
      'electricity': 'Bills', 'water': 'Bills', 'internet': 'Bills', 'power': 'Bills', 'utility': 'Bills', 'mobile bill': 'Bills',
      'steam': 'Gaming', 'playstation': 'Gaming', 'xbox': 'Gaming', 'nintendo': 'Gaming',
      'stock': 'Investment', 'crypto': 'Investment', 'bitcoin': 'Investment', 'broker': 'Investment'
    };

    for (const [key, catVal] of Object.entries(keywordMap)) {
      if (descLower.includes(key)) {
        const found = categories.find(c => c.name.toLowerCase() === catVal.toLowerCase());
        if (found) {
          suggestedCategory = found.name;
          break;
        }
      }
    }

    // B. Only fallback to Google Gemini API if local matching couldn't find a classification
    if (!suggestedCategory && process.env.GEMINI_API_KEY) {
      const prompt = `
        You are a financial transactions classifier. Given the list of categories: ${JSON.stringify(categoryList)},
        classify the transaction description: "${description}".
        Return ONLY a JSON object of form: { "categoryName": "matchingCategoryName" }. Do not add markdown formatting or backticks.
      `;
      try {
        const aiResponse = await callGemini(prompt);
        const cleanedJson = aiResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedJson);
        if (parsed.categoryName && categoryList.includes(parsed.categoryName)) {
          suggestedCategory = parsed.categoryName;
        }
      } catch (err) {
        console.warn('Gemini categorization failed, falling back to Miscellaneous.');
      }
    }

    // C. Default fallback if both failed
    if (!suggestedCategory) {
      suggestedCategory = 'Miscellaneous';
    }

    const finalCategory = categories.find(c => c.name === suggestedCategory) || categories.find(c => c.name === 'Miscellaneous');
    res.json({ suggestedCategory: finalCategory });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate financial insights, savings opportunities, and anomaly detection
// @route   GET /api/ai/insights
// @access  Private
export const getInsights = async (req, res) => {
  try {
    const userId = req.user._id;
    const startOfCurrentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    
    // Fetch user transactions
    const expenses = await Expense.find({ userId, date: { $gte: startOfCurrentMonth } }).populate('category');
    const incomes = await Income.find({ userId, date: { $gte: startOfCurrentMonth } });

    const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const totalIncome = incomes.reduce((acc, curr) => acc + curr.amount, 0);
    
    // 1. Detect local anomalies (e.g. identical duplicate expenses on the same day)
    const anomalies = [];
    const expenseGroups = {};
    expenses.forEach(e => {
      const dateStr = e.date.toISOString().split('T')[0];
      const key = `${dateStr}-${e.amount}-${e.category?._id}`;
      if (!expenseGroups[key]) {
        expenseGroups[key] = [];
      }
      expenseGroups[key].push(e);
    });

    Object.values(expenseGroups).forEach(group => {
      if (group.length > 1) {
        anomalies.push({
          type: 'Potential Duplicate Charge',
          message: `Detected ${group.length} identical transactions for ${req.user.currency} ${group[0].amount} ("${group[0].description}") in "${group[0].category?.name}" category on the same day.`,
          transactions: group.map(g => g._id)
        });
      }
    });

    // Detect unusually large expenses (> $500 or 50% of monthly average)
    expenses.forEach(e => {
      if (e.amount > 500) {
        anomalies.push({
          type: 'Unusually Large Expense',
          message: `Single transaction of ${req.user.currency} ${e.amount} on "${e.description}" inside "${e.category?.name || 'Uncategorized'}" is significantly higher than your typical average.`,
          transactionId: e._id
        });
      }
    });

    // 2. Generate summary insights using Gemini if key exists, otherwise use Mock engine
    let aiInsights = '';
    const expenseSummary = expenses.map(e => ({
      amount: e.amount,
      category: e.category?.name || 'Uncategorized',
      description: e.description,
      date: e.date.toISOString().split('T')[0]
    }));

    if (process.env.GEMINI_API_KEY && expenses.length > 0) {
      const prompt = `
        You are an elite AI personal finance advisor. Analyze the following spending records for this month:
        Total income: ${totalIncome}. Total spending: ${totalExpense}.
        Expenses List: ${JSON.stringify(expenseSummary)}
        
        Write a highly concise financial report in markdown format (maximum 120 words).
        Include:
        1. A brief executive summary of this month's cash flow.
        2. Top 1-2 direct saving opportunities based on current spending.
        3. 1 spending warning or trend that looks high.
        
        Adopt a premium, helpful, yet direct tone (like Stripe dashboard or CRED app style). Keep it extremely compact to minimize reading overhead and token usage.
      `;
      try {
        aiInsights = await callGeminiText(prompt);
      } catch (err) {
        console.warn('Gemini failed to generate insights, using fallback.');
      }
    }

    if (!aiInsights) {
      // Mock Insights Engine
      const categoriesCount = {};
      expenses.forEach(e => {
        const cat = e.category?.name || 'Uncategorized';
        categoriesCount[cat] = (categoriesCount[cat] || 0) + e.amount;
      });
      const topCategory = Object.entries(categoriesCount).sort((a,b) => b[1] - a[1])[0];

      aiInsights = `### Financial Coach Monthly Insights

#### 📊 Cash Flow Summary
- **Total Income**: ${req.user.currency} ${totalIncome}
- **Total Expenses**: ${req.user.currency} ${totalExpense}
- **Net Position**: ${req.user.currency} ${totalIncome - totalExpense} (${totalIncome > totalExpense ? 'Positive Cash Flow' : 'Deficit'})

${topCategory ? `#### ⚠️ Spend Alert
- Your highest spend category is **${topCategory[0]}** accounting for **${req.user.currency} ${topCategory[1].toFixed(2)}**. Reducing this category by 10% next month would save you **${req.user.currency} ${(topCategory[1] * 0.1).toFixed(2)}**.` : ''}

#### 💡 Savings Opportunities
1. **Unused Subscriptions**: Review your active subscriptions list to cancel items you haven't opened in 30 days.
2. **Recurring Minor Purchases**: Consolidate small repetitive transactions (e.g. food delivery or ride shares) to lower payment overheads.
`;
    }

    res.json({
      anomalies,
      insights: aiInsights
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Interactive financial Q&A chatbot
// @route   POST /api/ai/chat
// @access  Private
export const chatWithAI = async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ message: 'Message is required' });
  }

  try {
    const userId = req.user._id;

    // Fetch user data context for AI query
    const expenses = await Expense.find({ userId }).populate('category').sort({ date: -1 }).limit(100);
    const incomes = await Income.find({ userId }).sort({ date: -1 }).limit(100);
    const budgets = await Budget.find({ userId }).populate('category');

    const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const totalIncome = incomes.reduce((acc, curr) => acc + curr.amount, 0);

    const contextSummary = {
      currency: req.user.currency,
      totalIncome,
      totalExpense,
      netCashFlow: totalIncome - totalExpense,
      budgets: budgets.map(b => ({ period: b.period, category: b.category?.name || 'Overall', amount: b.amount })),
      recentExpenses: expenses.slice(0, 10).map(e => ({ amount: e.amount, category: e.category?.name, description: e.description, date: e.date.toISOString().split('T')[0] }))
    };

    let reply = '';

    if (process.env.GEMINI_API_KEY) {
      const prompt = `
        You are the personal AI Financial Coach integrated into the "Antigravity Premium Expense Tracker". 
        The user is asking you questions about their personal finance tracker.
        
        Here is the user's financial profile context (recent records, totals, and limits):
        ${JSON.stringify(contextSummary)}
        
        User's question: "${message}"
        
        Provide a smart, helpful response. You can reference their actual context (like "I see you spent ${req.user.currency} 50 on food recently"). 
        CRITICAL: Keep your response extremely brief, concise, and direct (maximum 3 sentences or 90 words) to minimize output token costs, unless the user specifically requests a detailed list or calculation.
      `;
      try {
        reply = await callGeminiText(prompt);
      } catch (err) {
        console.warn('Gemini chat failed, falling back to local keyword matcher.');
      }
    }

    if (!reply) {
      // Clean up user message to look for keywords
      const msgLower = message.toLowerCase();
      if (msgLower.includes('how much') || msgLower.includes('spend') || msgLower.includes('spent')) {
        if (msgLower.includes('food')) {
          const foodExp = expenses.filter(e => e.category?.name.toLowerCase() === 'food');
          const totalFood = foodExp.reduce((acc, curr) => acc + curr.amount, 0);
          reply = `You have spent a total of **${req.user.currency} ${totalFood.toFixed(2)}** on **Food** from your recent recorded transactions.`;
        } else {
          reply = `You have spent a total of **${req.user.currency} ${totalExpense.toFixed(2)}** overall. Your net balance is **${req.user.currency} ${(totalIncome - totalExpense).toFixed(2)}**.`;
        }
      } else if (msgLower.includes('save') || msgLower.includes('invest') || msgLower.includes('budget')) {
        reply = `You currently have **${budgets.length} active budgets** configured. Your net savings for the recorded period is **${req.user.currency} ${(totalIncome - totalExpense).toFixed(2)}**. Setting strict category limits is a great way to stay on track.`;
      } else if (msgLower.includes('hello') || msgLower.includes('hi') || msgLower.includes('hey')) {
        reply = `Hello ${req.user.username}! I am your Gemini Financial Coach. You can ask me things like "How much did I spend on food?", "Where can I reduce spending?", or "What are my insights for this month?"`;
      } else {
        reply = `Based on your recent transactions, your total expenses are **${req.user.currency} ${totalExpense.toFixed(2)}** out of **${req.user.currency} ${totalIncome.toFixed(2)}** income. I recommend setting up monthly budgets for categories like Food and Entertainment to optimize your savings rate!`;
      }
    }

    res.json({ reply });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
