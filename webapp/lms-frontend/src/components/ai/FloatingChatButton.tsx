/**
 * Floating Chat Button
 * Always visible button that opens/closes the AI chat in a modal/drawer
 */

import { useState, useEffect } from 'react';
import { useChatStore } from '../../stores/chatStore';
import { AIChat } from './AIChat';
import { aiAgentService } from '../../services/aiAgent';
import './FloatingChatButton.css';

export const FloatingChatButton: React.FC = () => {
  const { isChatOpen, toggleChat, closeChat } = useChatStore();
  const [isAgentOnline, setIsAgentOnline] = useState(false);
  const [showBadge, setShowBadge] = useState(false);

  // Check agent health on mount
  useEffect(() => {
    const checkHealth = async () => {
      const online = await aiAgentService.healthCheck();
      setIsAgentOnline(online);
    };

    checkHealth();

    // Recheck every 30 seconds
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  // Show badge for first-time users
  useEffect(() => {
    const hasSeenChat = localStorage.getItem('ai-chat-seen');
    if (!hasSeenChat) {
      setShowBadge(true);
      setTimeout(() => {
        localStorage.setItem('ai-chat-seen', 'true');
        setShowBadge(false);
      }, 5000);
    }
  }, []);

  return (
    <>
      {/* Floating Button */}
      <button
        className={`floating-chat-button ${isChatOpen ? 'open' : ''} ${!isAgentOnline ? 'offline' : ''}`}
        onClick={toggleChat}
        title={isAgentOnline ? 'Otwórz Chat AI' : 'AI Agent może być niedostępny'}
      >
        {isChatOpen ? (
          // Close icon
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              d="M18 6L6 18M6 6l12 12"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          // Chat icon
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {/* Online indicator */}
        {isAgentOnline && (
          <span className="online-indicator" title="AI Agent online" />
        )}

        {/* New feature badge */}
        {showBadge && !isChatOpen && (
          <span className="new-badge">Nowe!</span>
        )}
      </button>

      {/* Chat Modal/Drawer */}
      {isChatOpen && (
        <div className="chat-drawer-overlay" onClick={closeChat}>
          <div
            className="chat-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <AIChat />
          </div>
        </div>
      )}
    </>
  );
};
