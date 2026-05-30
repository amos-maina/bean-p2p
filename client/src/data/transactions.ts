import { Transaction } from '../types';

export const transactions: Transaction[] = [
  { id: 1,  type: 'out',     name: 'Amina Wanjiru',    handle: '@amina-ke',  amount: 500,  time: '2:34 PM',  date: 'Today',        status: 'completed', note: 'Lunch money'      },
  { id: 2,  type: 'in',      name: 'Brian Otieno',     handle: '@brian254', amount: 4000, time: '9:18 AM',  date: 'Today',        status: 'completed', note: 'Rent split'       },
  { id: 3,  type: 'cashin',  name: 'M-Pesa Top-up',    handle: 'Safaricom', amount: 5000, time: '8:02 AM',  date: 'Today',        status: 'completed'                           },
  { id: 4,  type: 'out',     name: 'Kioni Kamau',      handle: '@kioni-nbi',amount: 750,  time: '6:45 PM',  date: 'Yesterday',    status: 'completed', note: 'Groceries share'  },
  { id: 5,  type: 'out',     name: 'Zanele Dube',      handle: '@zanele-za',amount: 2500, time: '3:12 PM',  date: 'Yesterday',    status: 'completed', note: 'Trip contribution' },
  { id: 6,  type: 'in',      name: 'Ravi Sharma',      handle: '@ravi-in',  amount: 1200, time: '11:30 AM', date: 'Yesterday',    status: 'completed'                           },
  { id: 7,  type: 'cashout', name: 'M-Pesa Withdrawal',handle: 'Safaricom', amount: 3000, time: '10:00 AM', date: 'Mon, 6 Jan',   status: 'completed'                           },
  { id: 8,  type: 'out',     name: 'Moses Kipchoge',   handle: '@moses-ke', amount: 150,  time: '4:55 PM',  date: 'Mon, 6 Jan',   status: 'failed',    note: 'Matatu fare'      },
  { id: 9,  type: 'in',      name: 'Brian Otieno',     handle: '@brian254', amount: 800,  time: '1:22 PM',  date: 'Sun, 5 Jan',   status: 'completed'                           },
  { id: 10, type: 'cashin',  name: 'Airtel Money',     handle: 'Airtel',    amount: 2000, time: '9:05 AM',  date: 'Sun, 5 Jan',   status: 'pending'                             },
];
