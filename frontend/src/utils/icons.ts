export const getCategoryIcon = (categoryName: string): string => {
  const name = categoryName?.toLowerCase() || '';
  if (name.includes('food') || name.includes('dining') || name.includes('restaurant') || name.includes('cafe')) return '🍕';
  if (name.includes('transport') || name.includes('taxi') || name.includes('cab') || name.includes('uber') || name.includes('car')) return '🚗';
  if (name.includes('fuel') || name.includes('gas') || name.includes('petrol')) return '⛽';
  if (name.includes('rent') || name.includes('housing') || name.includes('accommodation') || name.includes('house')) return '🏠';
  if (name.includes('shopping') || name.includes('clothes') || name.includes('groceries') || name.includes('supermarket')) return '🛍️';
  if (name.includes('medical') || name.includes('health') || name.includes('hospital') || name.includes('doctor') || name.includes('pharmacy')) return '🏥';
  if (name.includes('travel') || name.includes('flight') || name.includes('hotel') || name.includes('vacation')) return '✈️';
  if (name.includes('entertainment') || name.includes('movie') || name.includes('netflix') || name.includes('film') || name.includes('show')) return '🎬';
  if (name.includes('education') || name.includes('school') || name.includes('college') || name.includes('course') || name.includes('book')) return '🎓';
  if (name.includes('bills') || name.includes('electricity') || name.includes('water') || name.includes('utility') || name.includes('recharge')) return '📄';
  if (name.includes('subscription') || name.includes('youtube') || name.includes('spotify') || name.includes('saas')) return '📺';
  if (name.includes('gaming') || name.includes('games') || name.includes('steam') || name.includes('playstation') || name.includes('xbox')) return '🎮';
  if (name.includes('investment') || name.includes('stocks') || name.includes('crypto') || name.includes('mutual')) return '📈';
  if (name.includes('savings') || name.includes('piggy') || name.includes('deposit')) return '🐷';
  if (name.includes('salary') || name.includes('payout') || name.includes('wage') || name.includes('income')) return '💼';
  if (name.includes('freelance') || name.includes('contract')) return '💻';
  if (name.includes('bonus') || name.includes('gift')) return '🎁';
  if (name.includes('interest')) return '💰';
  if (name.includes('cashback') || name.includes('refund')) return '🪙';
  if (name.includes('insurance')) return '🛡️';
  if (name.includes('tax')) return '🏛️';
  
  // Defaults
  if (name.includes('income')) return '💵';
  return '📦'; // Miscellaneous / other
};
