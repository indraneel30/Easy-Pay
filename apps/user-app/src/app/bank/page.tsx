"use client";
import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function BankPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bankBalance, setBankBalance] = useState<number | null>(null);
  const [showAddBalance, setShowAddBalance] = useState(false);
  const [addBalanceAmount, setAddBalanceAmount] = useState(0);
  const [addBalanceCredentials, setAddBalanceCredentials] = useState({
    email: '',
    password: ''
  });
  
  const amount = searchParams.get('amount');
  const type = searchParams.get('type') || 'add'; // 'add' or 'withdraw'
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    amount: amount || '',
    type: type
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/bank/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          userPhone: (session?.user as any)?.phone
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Redirect back to dashboard with success message
        router.push(`/dashboard?success=${data.message}`);
      } else {
        setError(data.error || 'Transaction failed');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const fetchBankBalance = async () => {
    if (!session?.user) return;
    
    try {
      const response = await fetch(`/api/wallet?phone=${(session.user as any).phone}`);
      const data = await response.json();
      if (data.bankBalance !== undefined) {
        setBankBalance(data.bankBalance);
      }
    } catch (error) {
      console.error('Error fetching bank balance:', error);
    }
  };

  const handleAddBankBalance = async () => {
    if (addBalanceAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (!addBalanceCredentials.email || !addBalanceCredentials.password) {
      setError('Please enter your email and password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/bank/add-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userPhone: (session?.user as any)?.phone,
          amount: addBalanceAmount,
          email: addBalanceCredentials.email,
          password: addBalanceCredentials.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        setBankBalance(data.newBankBalance);
        setAddBalanceAmount(0);
        setAddBalanceCredentials({ email: '', password: '' });
        setShowAddBalance(false);
        setError('');
      } else {
        setError(data.error || 'Failed to add bank balance');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch bank balance on component mount
  React.useEffect(() => {
    fetchBankBalance();
  }, [session]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Bank Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">EasyPay Bank</h1>
          <p className="text-gray-600 mt-2">
            {type === 'add' ? 'Add Funds to Wallet' : 'Withdraw from Wallet'}
          </p>
        </div>

        {/* Bank Balance */}
        <div className="bg-blue-50 rounded-lg p-4 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-blue-600 font-medium">Bank Balance:</span>
            <span className="text-xl font-bold text-blue-900">
              ₹{bankBalance !== null ? bankBalance.toFixed(2) : '...'}
            </span>
          </div>
          {type === 'add' && bankBalance !== null && Number(amount) > bankBalance && (
            <div className="mt-2 p-2 bg-red-100 border border-red-200 rounded text-red-700 text-sm">
              ⚠️ Insufficient bank balance. You need ₹{Number(amount) - bankBalance} more.
            </div>
          )}
        </div>

        {/* Transaction Details */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Amount:</span>
            <span className="text-xl font-bold text-gray-900">₹{amount}</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-gray-600">Type:</span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              type === 'add' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-orange-100 text-orange-800'
            }`}>
              {type === 'add' ? 'Add Funds' : 'Withdraw'}
            </span>
          </div>
        </div>

        {/* Bank Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Bank Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your bank email"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Bank Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="Enter your bank password"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 rounded-lg font-medium text-white transition-colors ${
                loading
                  ? 'bg-gray-400 cursor-not-allowed'
                  : type === 'add'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-orange-600 hover:bg-orange-700'
              }`}
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </div>
              ) : (
                `${type === 'add' ? 'Add' : 'Withdraw'} ₹${amount}`
              )}
            </button>

            <button
              type="button"
              onClick={() => router.back()}
              className="w-full py-3 px-4 rounded-lg font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>

        {/* Add Bank Balance Section */}
        {bankBalance !== null && (
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 className="text-lg font-semibold text-yellow-800 mb-3">
              {type === 'add' && Number(amount) > bankBalance 
                ? 'Need more bank balance?' 
                : 'Add Money to Bank Balance'}
            </h3>
            {!showAddBalance ? (
              <button
                type="button"
                onClick={() => setShowAddBalance(true)}
                className="w-full bg-yellow-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-yellow-700 transition-colors"
              >
                💰 Add Money to Bank Balance
              </button>
            ) : (
              <div className="space-y-3">
                <input
                  type="number"
                  placeholder="Enter amount to add"
                  value={addBalanceAmount}
                  onChange={(e) => setAddBalanceAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                />
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={addBalanceCredentials.email}
                  onChange={(e) => setAddBalanceCredentials({...addBalanceCredentials, email: e.target.value})}
                  className="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                />
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={addBalanceCredentials.password}
                  onChange={(e) => setAddBalanceCredentials({...addBalanceCredentials, password: e.target.value})}
                  className="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleAddBankBalance}
                    disabled={loading || addBalanceAmount <= 0 || !addBalanceCredentials.email || !addBalanceCredentials.password}
                    className="flex-1 bg-yellow-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-yellow-700 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Adding...' : 'Add to Bank'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddBalance(false);
                      setAddBalanceCredentials({ email: '', password: '' });
                    }}
                    className="px-4 py-2 text-yellow-600 border border-yellow-300 rounded-lg hover:bg-yellow-100 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bank Info */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="text-center text-sm text-gray-500">
            <p className="mb-2">🔒 Secure banking powered by EasyPay</p>
            <p>Use your user app email and password to authenticate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
