import { useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { format, parseISO, isAfter, isSameDay } from 'date-fns';

export function useRecurringExpenses() {
  const { transactions, addTransaction, updateTransaction } = useAppStore();

  useEffect(() => {
    const processRecurring = () => {
      const now = new Date();
      const todayStr = format(now, 'yyyy-MM-dd');
      
      const recurringTx = transactions.filter(t => t.isRecurring && t.autoDeduct && t.dueDate);

      recurringTx.forEach(tx => {
        if (!tx.dueDate) return;

        const dueDateObj = parseISO(tx.dueDate);
        
        // If due date is today or has passed
        if (isSameDay(dueDateObj, now) || isAfter(now, dueDateObj)) {
          // 1. Create a new transaction for today with the same details
          addTransaction({
            date: now.toISOString(),
            sales: 0,
            expenses: tx.expenses,
            paymentType: tx.paymentType,
            note: tx.note,
            category: tx.category,
            // the new one is not recurring itself, just a record
            // wait, if we make the new one not recurring, then the old one stays recurring but we need to update the old one's next due date!
          });

          // 2. Update the original transaction's next due date
          const nextDueDate = new Date(dueDateObj);
          if (tx.recurringFrequency === 'daily') {
            nextDueDate.setDate(nextDueDate.getDate() + 1);
          } else if (tx.recurringFrequency === 'weekly') {
            nextDueDate.setDate(nextDueDate.getDate() + 7);
          } else if (tx.recurringFrequency === 'monthly') {
            nextDueDate.setMonth(nextDueDate.getMonth() + 1);
          } else if (tx.recurringFrequency === 'yearly') {
            nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
          } else {
            // Default to monthly if not set
            nextDueDate.setMonth(nextDueDate.getMonth() + 1);
          }

          // In case the new due date is still in the past (e.g. app wasn't opened for months),
          // increment until it's in the future or today
          while (isAfter(now, nextDueDate) && !isSameDay(now, nextDueDate)) {
            if (tx.recurringFrequency === 'daily') {
              nextDueDate.setDate(nextDueDate.getDate() + 1);
            } else if (tx.recurringFrequency === 'weekly') {
              nextDueDate.setDate(nextDueDate.getDate() + 7);
            } else if (tx.recurringFrequency === 'monthly') {
              nextDueDate.setMonth(nextDueDate.getMonth() + 1);
            } else if (tx.recurringFrequency === 'yearly') {
              nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
            }
          }

          updateTransaction(tx.id, {
            dueDate: nextDueDate.toISOString()
          });
        }
      });
    };

    processRecurring();
    
    // Check every hour just in case they keep the app open
    const interval = setInterval(processRecurring, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [transactions, addTransaction, updateTransaction]);
}
