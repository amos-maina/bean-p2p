import React, { useState } from 'react';
import { AlertCircle, Send, Loader, Check, Bug, AlertTriangle, HelpCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getStoredAccessToken } from '../api/client';

export function ReportIssue() {
  const { user } = useAppContext();
  const [issueType, setIssueType] = useState<'bug' | 'payment' | 'account' | 'other'>('bug');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState(user?.phone || '');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!subject || !description) {
      setError('Please fill in all fields');
      return;
    }

    setIsLoading(true);

    try {
      const token = getStoredAccessToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('http://localhost:3000/issues/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          issueType,
          subject,
          description,
          email,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to submit report');
      }

      setSuccess(true);
      setSubject('');
      setDescription('');
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setIsLoading(false);
    }
  };

  const issueTypes = [
    { value: 'bug', label: 'Bug Report', icon: <Bug className="w-4 h-4" /> },
    { value: 'payment', label: 'Payment Issue', icon: <AlertTriangle className="w-4 h-4" /> },
    { value: 'account', label: 'Account Issue', icon: <HelpCircle className="w-4 h-4" /> },
    { value: 'other', label: 'Other', icon: <AlertCircle className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Report an Issue</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Help us improve by reporting problems</p>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-6">
          {/* Info Alert */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-900 dark:text-blue-100">
              Thank you for helping us improve Beam. We read every report and will get back to you shortly.
            </p>
          </div>

          {success && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex gap-3">
              <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-green-900 dark:text-green-100">Issue reported successfully</p>
                <p className="text-sm text-green-800 dark:text-green-200">We'll investigate and contact you soon</p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Issue Type */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">
                What type of issue?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {issueTypes.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setIssueType(type.value as any)}
                    className={`py-2 px-3 rounded-lg border-2 transition-all flex items-center justify-center gap-2 font-medium text-sm ${
                      issueType === type.value
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {type.icon}
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief description of the issue"
                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide more details about the issue. What were you trying to do? What happened instead?"
                rows={6}
                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Include steps to reproduce the issue if possible
              </p>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                We'll use this to follow up with you
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !subject || !description}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Submit Report
                </>
              )}
            </button>
          </form>

          {/* FAQ Section */}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6 space-y-3">
            <h3 className="font-semibold text-gray-900 dark:text-white">Need immediate help?</h3>
            <div className="space-y-2">
              <a
                href="/help"
                className="block p-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition text-sm font-medium text-blue-600 dark:text-blue-400"
              >
                Check Help & FAQ
              </a>
              <a
                href="tel:+254700000000"
                className="block p-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition text-sm font-medium text-blue-600 dark:text-blue-400"
              >
                Call Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}