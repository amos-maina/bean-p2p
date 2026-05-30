import React, { useState } from 'react';
import { Share2, Copy, X, Check, MessageCircle, Mail, Link as LinkIcon, Send } from 'lucide-react';

interface ShareOptions {
  title: string;
  text: string;
  url?: string;
  hashtags?: string[];
}

interface ShareComponentProps {
  title: string;
  text: string;
  url?: string;
  shareType?: 'profile' | 'transfer' | 'custom';
  handle?: string;
  amount?: number;
  recipient?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

/**
 * Social sharing URLs
 */
const getSocialShareUrl = (platform: string, options: ShareOptions): string => {
  const { title, text, url, hashtags } = options;
  const baseUrl = url || window.location.href;
  const hashtagStr = hashtags ? `${hashtags.join(' ')}` : '';

  switch (platform) {
    case 'whatsapp':
      return `https://wa.me/?text=${encodeURIComponent(`${text}\n${baseUrl}`)}`;

    case 'telegram':
      return `https://t.me/share/url?url=${encodeURIComponent(baseUrl)}&text=${encodeURIComponent(text)}`;

    case 'twitter':
      return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(baseUrl)}&hashtags=${encodeURIComponent(hashtagStr)}`;

    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(baseUrl)}&quote=${encodeURIComponent(text)}`;

    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(baseUrl)}`;

    case 'email':
      return `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${baseUrl}`)}`;

    default:
      return baseUrl;
  }
};

export function ShareButton({
  title,
  text,
  url,
  shareType = 'custom',
  handle,
  amount,
  recipient,
}: Omit<ShareComponentProps, 'isOpen' | 'onClose'>) {
  const [showModal, setShowModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url: url || window.location.href,
        });
      } catch (error) {
        console.error('Share failed:', error);
      }
    } else {
      setShowModal(true);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleSocialShare = (platform: string) => {
    const shareUrl = getSocialShareUrl(platform, {
      title,
      text,
      url,
      hashtags: ['BeamWallet', 'SendMoney'],
    });
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  return (
    <>
      <button
        onClick={handleNativeShare}
        className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 text-sm font-semibold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition"
      >
        <Share2 className="w-4 h-4" /> Share
      </button>

      {showModal && (
        <ShareModal
          title={title}
          text={text}
          url={url}
          shareType={shareType}
          handle={handle}
          amount={amount}
          recipient={recipient}
          onClose={() => setShowModal(false)}
          onCopyLink={handleCopyLink}
          copied={copied}
          onSocialShare={handleSocialShare}
        />
      )}
    </>
  );
}

function ShareModal({
  title,
  text,
  url,
  shareType,
  handle,
  amount,
  recipient,
  onClose,
  onCopyLink,
  copied,
  onSocialShare,
}: ShareComponentProps & {
  onCopyLink: () => void;
  copied: boolean;
  onSocialShare: (platform: string) => void;
}) {
  const platforms = [
    {
      name: 'WhatsApp',
      icon: '💬',
      id: 'whatsapp',
      color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-300',
    },
    {
      name: 'Telegram',
      icon: '✈️',
      id: 'telegram',
      color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300',
    },
    {
      name: 'Twitter',
      icon: '𝕏',
      id: 'twitter',
      color: 'bg-slate-100 dark:bg-slate-900/30 text-slate-600 dark:text-slate-300',
    },
    {
      name: 'Facebook',
      icon: 'f',
      id: 'facebook',
      color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300',
    },
    {
      name: 'Email',
      icon: '✉️',
      id: 'email',
      color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-300',
    },
  ];

  const getShareMessage = () => {
    switch (shareType) {
      case 'profile':
        return `Join me on Beam Wallet! Send money instantly with M-Pesa. My handle is @${handle}`;

      case 'transfer':
        return `I just sent you KSh ${amount?.toLocaleString()} on Beam Wallet! Use your Beam handle or M-Pesa to receive it.`;

      default:
        return text;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Share</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Share Message */}
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3 border border-slate-200 dark:border-slate-600">
          <p className="text-sm text-gray-900 dark:text-white">{getShareMessage()}</p>
        </div>

        {/* Copy Link Section */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Or copy link</p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={url || window.location.href}
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white truncate"
            />
            <button
              onClick={onCopyLink}
              className={`px-3 py-2 rounded-lg transition flex items-center gap-1 text-xs font-semibold ${
                copied
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-300'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Copy
                </>
              )}
            </button>
          </div>
        </div>

        {/* Social Share Buttons */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Share on social</p>
          <div className="grid grid-cols-2 gap-2">
            {platforms.map((platform) => (
              <button
                key={platform.id}
                onClick={() => onSocialShare(platform.id)}
                className={`py-2 px-3 rounded-lg font-medium text-sm transition flex items-center justify-center gap-2 ${platform.color}`}
              >
                <span>{platform.icon}</span>
                <span className="text-xs">{platform.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-semibold transition"
        >
          Close
        </button>
      </div>
    </div>
  );
}

/**
 * Quick Share Hook
 */
export function useShare() {
  const share = async (options: ShareOptions) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: options.title,
          text: options.text,
          url: options.url,
        });
        return true;
      } catch (error) {
        // User cancelled share
        console.error('Share cancelled:', error);
        return false;
      }
    }
    return false;
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.error('Failed to copy:', error);
      return false;
    }
  };

  const shareOnSocial = (platform: string, options: ShareOptions) => {
    const url = getSocialShareUrl(platform, options);
    window.open(url, '_blank', 'width=600,height=400');
  };

  return {
    share,
    copyToClipboard,
    shareOnSocial,
  };
}