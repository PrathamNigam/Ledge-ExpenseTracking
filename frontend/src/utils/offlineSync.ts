export interface OfflineTransaction {
  id: string;
  type: 'expense' | 'income';
  payload: any;
  createdAt: string;
}

// Queue transaction when offline
export const queueOfflineTransaction = (type: 'expense' | 'income', payload: any) => {
  const queue = getOfflineQueue();
  const newTxn: OfflineTransaction = {
    id: Math.random().toString(36).substring(2, 9),
    type,
    payload,
    createdAt: new Date().toISOString()
  };
  
  queue.push(newTxn);
  localStorage.setItem('offline_transactions', JSON.stringify(queue));
  
  // Show a simulated offline sync toast alert
  alert('You are currently offline. Transaction has been queued and will sync automatically when you are back online!');
};

// Retrieve queue
export const getOfflineQueue = (): OfflineTransaction[] => {
  const stored = localStorage.getItem('offline_transactions');
  return stored ? JSON.parse(stored) : [];
};

// Sync queue with backend when online
export const syncOfflineTransactions = async (token: string) => {
  const queue = getOfflineQueue();
  if (queue.length === 0) return;

  console.log(`Syncing ${queue.length} offline transactions...`);

  for (const item of queue) {
    try {
      const endpoint = item.type === 'income' ? 'income' : 'expenses';
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(item.payload)
      });

      if (response.ok) {
        // Remove from local cache queue upon success
        const currentQueue = getOfflineQueue();
        const updated = currentQueue.filter(q => q.id !== item.id);
        localStorage.setItem('offline_transactions', JSON.stringify(updated));
      }
    } catch (error) {
      console.error('Failed to sync offline transaction:', error);
      break; // stop processing remaining items if connection is still spotty
    }
  }
};
