import React, { useState } from 'react';
import { ChevronDown, Search, HelpCircle, Shield, CreditCard, Phone, AlertCircle } from 'lucide-react';

interface FAQItem {
  category: string;
  icon: React.ReactNode;
  items: {
    question: string;
    answer: string;
  }[];
}

const faqData: FAQItem[] = [
  {
    category: 'Getting Started',
    icon: <HelpCircle className="w-5 h-5" />,
    items: [
      {
        question: 'How do I create a Beam wallet account?',
        answer:
          'Download the Beam app, enter your phone number, create a 6-digit PIN, and verify your phone. Your account is instantly ready to use.',
      },
      {
        question: 'What do I need to get started?',
        answer: 'You only need a valid phone number and a 6-digit PIN. No documents required to start sending and receiving money.',
      },
      {
        question: 'Is Beam available in my region?',
        answer: 'Beam is currently available in Kenya. We are expanding to other East African countries soon.',
      },
    ],
  },
  {
    category: 'Deposits & Withdrawals',
    icon: <CreditCard className="w-5 h-5" />,
    items: [
      {
        question: 'How do I deposit money?',
        answer:
          'Tap "Deposit" in the app, enter the amount and M-Pesa phone number, confirm, and you\'ll receive an M-Pesa prompt. Enter your M-Pesa PIN to complete the deposit.',
      },
      {
        question: 'How long does a deposit take?',
        answer:
          'Deposits are instant. Money appears in your Beam wallet as soon as M-Pesa confirms the payment (usually within seconds).',
      },
      {
        question: 'What\'s the minimum and maximum deposit?',
        answer: 'You can deposit between KSh 10 and KSh 150,000 in a single transaction. There\'s no daily limit on total deposits.',
      },
      {
        question: 'How do I withdraw money?',
        answer:
          'Tap "Withdraw", enter the amount and M-Pesa number, verify with your PIN, and the money is sent to your M-Pesa. It usually arrives within seconds.',
      },
      {
        question: 'Are there fees for deposits or withdrawals?',
        answer:
          'No! Deposits and withdrawals are completely free. We don\'t charge any fees for moving money in or out of your Beam wallet.',
      },
    ],
  },
  {
    category: 'Security',
    icon: <Shield className="w-5 h-5" />,
    items: [
      {
        question: 'Is my money safe on Beam?',
        answer:
          'Yes. Your money is protected by bank-grade encryption, 6-digit PIN protection, optional biometric authentication, and secure servers.',
      },
      {
        question: 'What if I forget my PIN?',
        answer:
          'You can reset your PIN using your recovery phrase. Go to Settings > Change PIN and follow the recovery process.',
      },
      {
        question: 'What\'s a recovery phrase and why do I need one?',
        answer:
          'A recovery phrase is a backup of your account. If you lose access to your device, you can use it to restore your account and access your funds. Store it safely.',
      },
      {
        question: 'What should I do if my account is compromised?',
        answer:
          'Contact our support team immediately. We can freeze your account and help you secure it. Your funds remain protected.',
      },
    ],
  },
  {
    category: 'Sending Money',
    icon: <Phone className="w-5 h-5" />,
    items: [
      {
        question: 'How do I send money to another Beam user?',
        answer:
          'Tap "Send", enter the recipient\'s Beam handle, amount, verify with your PIN. Money is sent instantly.',
      },
      {
        question: 'Can I send money to non-Beam users?',
        answer:
          'Yes! You can withdraw to any M-Pesa account. Your recipient doesn\'t need to have Beam.',
      },
      {
        question: 'What\'s the maximum I can send in a day?',
        answer: 'The daily limit is KSh 150,000. This resets at midnight every day.',
      },
      {
        question: 'Can I send money offline?',
        answer:
          'Enable "Offline Mode" in Settings. You can generate SMS codes that friends can redeem even without internet. Perfect for remote areas.',
      },
    ],
  },
  {
    category: 'Account & Profile',
    icon: <AlertCircle className="w-5 h-5" />,
    items: [
      {
        question: 'How do I verify my account (KYC)?',
        answer:
          'Go to Settings > KYC Verification. You\'ll need to provide your ID, photo, and basic details. Verification takes 10-15 minutes.',
      },
      {
        question: 'Why do I need KYC verification?',
        answer:
          'KYC (Know Your Customer) is required by law in Kenya. It helps prevent fraud and unlocks higher transaction limits.',
      },
      {
        question: 'What\'s the maximum balance I can hold?',
        answer: 'Unverified accounts: KSh 500,000. Verified accounts: No limit. Verify your account to access higher limits.',
      },
      {
        question: 'Can I change my phone number?',
        answer:
          'Go to Settings > Edit Profile. You\'ll need to verify the new number. Your account stays the same.',
      },
    ],
  },
];

export function Help() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItems, setExpandedItems] = useState<number[]>([]);

  const toggleExpand = (index: number) => {
    setExpandedItems((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  };

  const filteredFAQ = faqData
    .map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.answer.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((category) => category.items.length > 0);

  let itemIndex = 0;
  const getItemIndex = () => itemIndex++;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Help & FAQ</h1>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search questions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* FAQ Content */}
      <div className="p-4 space-y-6">
        {filteredFAQ.length === 0 ? (
          <div className="text-center py-12">
            <HelpCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No results found for "{searchQuery}"</p>
          </div>
        ) : (
          filteredFAQ.map((category) => (
            <div key={category.category} className="space-y-3">
              {/* Category Header */}
              <div className="flex items-center gap-2 px-4 py-2">
                <span className="text-blue-600 dark:text-blue-400">{category.icon}</span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{category.category}</h2>
              </div>

              {/* FAQ Items */}
              <div className="space-y-2">
                {category.items.map((item, idx) => {
                  const currentIndex = itemIndex++;

                  return (
                    <button
                      key={idx}
                      onClick={() => toggleExpand(currentIndex)}
                      className="w-full text-left bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 hover:border-blue-300 dark:hover:border-blue-600 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-sm flex-1">{item.question}</h3>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform ${
                            expandedItems.includes(currentIndex) ? 'rotate-180' : ''
                          }`}
                        />
                      </div>

                      {/* Answer */}
                      {expandedItems.includes(currentIndex) && (
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">{item.answer}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {/* Contact Support */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-6 text-center space-y-3">
          <h3 className="font-bold text-gray-900 dark:text-white">Didn't find your answer?</h3>
          <p className="text-sm text-blue-900 dark:text-blue-100">
            Our support team is here to help. Contact us anytime.
          </p>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition">
            Contact Support
          </button>
        </div>
      </div>
    </div>
  );
}