/**
 * AI Chat Component
 * Minimalist chat interface with hamburger menu for history and tasks
 */

import { useState, useEffect, useRef } from 'react';
import {
  MainContainer,
  ChatContainer,
  MessageList,
  Message,
  MessageInput,
  TypingIndicator,
} from '@chatscope/chat-ui-kit-react';
import '@chatscope/chat-ui-kit-styles/dist/default/styles.min.css';
import { useChatStore } from '../../stores/chatStore';
import { aiAgentService, type AIMessage, type AITask, type AIConversation } from '../../services/aiAgent';
import './AIChat.css';

export const AIChat: React.FC = () => {
  const {
    currentConversationId,
    getCurrentConversation,
    createConversation,
    selectConversation,
    deleteConversation,
    addMessage,
    updateLastMessage,
    isStreaming,
    setStreaming,
    closeChat,
    availableTasks,
    setAvailableTasks,
    selectedTaskId,
    selectTask,
    conversations,
  } = useChatStore();

  const [inputValue, setInputValue] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentConversation = getCurrentConversation();

  // Load available tasks on mount
  useEffect(() => {
    const loadTasks = async () => {
      const tasks = await aiAgentService.getTasks();
      setAvailableTasks(tasks);
    };
    loadTasks();
  }, [setAvailableTasks]);

  // Create first conversation if none exists
  useEffect(() => {
    if (!currentConversationId) {
      createConversation('Nowa rozmowa');
    }
  }, [currentConversationId, createConversation]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [currentConversation?.messages]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !currentConversationId || isStreaming) return;

    const userMessage: AIMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };

    addMessage(currentConversationId, userMessage);
    setInputValue('');
    setStreaming(true);

    const assistantMessage: AIMessage = {
      id: `msg_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };

    addMessage(currentConversationId, assistantMessage);

    try {
      setErrorMessage(null);
      const sessionId = currentConversation?.sessionId;

      await aiAgentService.askStream(
        text.trim(),
        {
          onToken: (token: string) => {
            updateLastMessage(
              currentConversationId,
              (assistantMessage.content += token)
            );
          },
          onComplete: (fullResponse: string) => {
            updateLastMessage(currentConversationId, fullResponse);
            setStreaming(false);
          },
          onError: (error: Error) => {
            const errorMsg = `Błąd: ${error.message}`;
            updateLastMessage(currentConversationId, errorMsg);
            setErrorMessage('Nie udało się połączyć z AI');
            setStreaming(false);
          },
        },
        sessionId
      );
    } catch (error) {
      const errorMsg = `Błąd: ${(error as Error).message}`;
      updateLastMessage(currentConversationId, errorMsg);
      setErrorMessage('Nie udało się połączyć z AI');
      setStreaming(false);
    }
  };

  const handleFeedback = async (_messageId: string, messageIdx: number, isPositive: boolean) => {
    const sessionId = currentConversation?.sessionId || currentConversationId || '';
    await aiAgentService.sendFeedback(
      sessionId,
      messageIdx,
      isPositive ? 'positive' : 'negative'
    );
  };

  const handleNewChat = () => {
    createConversation('Nowa rozmowa');
    setShowMenu(false);
  };

  const handleSelectConversation = (id: string) => {
    selectConversation(id);
    setShowMenu(false);
  };

  const handleSelectTask = (taskId: string | null) => {
    selectTask(taskId);
    createConversation(taskId ? `Zadanie: ${tasksArray.find(t => t.id === taskId)?.name}` : 'Nowa rozmowa', taskId || undefined);
    setShowMenu(false);
  };

  const handleDeleteConversation = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteConversation(id);
  };

  const tasksArray = Array.isArray(availableTasks) ? availableTasks : [];
  const conversationsArray = Array.isArray(conversations) ? conversations : [];

  // Format date for display
  const formatDate = (date: Date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Dzisiaj';
    if (days === 1) return 'Wczoraj';
    if (days < 7) return `${days} dni temu`;
    return d.toLocaleDateString('pl-PL');
  };

  return (
    <div className="ai-chat-container">
      {errorMessage && (
        <div className="error-banner">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)}>✕</button>
        </div>
      )}

      {/* Minimal Header */}
      <div className="chat-header">
        <button className="header-btn" onClick={closeChat} title="Zamknij">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <div className="header-title">AI Chat</div>

        <button
          className={`header-btn hamburger ${showMenu ? 'active' : ''}`}
          onClick={() => setShowMenu(!showMenu)}
          title="Menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      {/* Slide-out Menu */}
      <div className={`chat-menu ${showMenu ? 'open' : ''}`} ref={menuRef}>
        <div className="menu-section">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" strokeLinecap="round"/>
            </svg>
            Nowa rozmowa
          </button>
        </div>

        {tasksArray.length > 0 && (
          <div className="menu-section">
            <div className="menu-section-title">Zadania AI</div>
            {tasksArray.map((task: AITask) => (
              <button
                key={task.id}
                className={`menu-item task-item ${selectedTaskId === task.id ? 'active' : ''}`}
                onClick={() => handleSelectTask(task.id)}
              >
                <div className="menu-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round"/>
                  </svg>
                </div>
                <div className="menu-item-content">
                  <div className="menu-item-title">{task.name}</div>
                  <div className="menu-item-desc">{task.description}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="menu-section">
          <div className="menu-section-title">Historia rozmów</div>
          {conversationsArray.length === 0 ? (
            <div className="menu-empty">Brak rozmów</div>
          ) : (
            conversationsArray.slice(0, 20).map((conv: AIConversation) => (
              <button
                key={conv.id}
                className={`menu-item ${currentConversationId === conv.id ? 'active' : ''}`}
                onClick={() => handleSelectConversation(conv.id)}
              >
                <div className="menu-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className="menu-item-content">
                  <div className="menu-item-title">{conv.title}</div>
                  <div className="menu-item-desc">{formatDate(conv.updatedAt)}</div>
                </div>
                <button
                  className="menu-item-delete"
                  onClick={(e) => handleDeleteConversation(e, conv.id)}
                  title="Usuń"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
                  </svg>
                </button>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <MainContainer>
        <ChatContainer>
          <MessageList
            ref={messageListRef}
            typingIndicator={
              isStreaming ? <TypingIndicator content="AI pisze..." /> : null
            }
          >
            {currentConversation?.messages.map((msg: AIMessage, idx: number) => (
              <Message
                key={msg.id}
                model={{
                  message: msg.content,
                  sentTime: msg.timestamp.toISOString(),
                  sender: msg.role === 'user' ? 'Ty' : 'AI',
                  direction: msg.role === 'user' ? 'outgoing' : 'incoming',
                  position: 'single',
                }}
              >
                {msg.role === 'assistant' && msg.content && (
                  <Message.Footer>
                    <div className="message-actions">
                      <button
                        className="feedback-btn"
                        onClick={() => handleFeedback(msg.id, idx, true)}
                        title="Dobra odpowiedź"
                      >
                        👍
                      </button>
                      <button
                        className="feedback-btn"
                        onClick={() => handleFeedback(msg.id, idx, false)}
                        title="Zła odpowiedź"
                      >
                        👎
                      </button>
                    </div>
                  </Message.Footer>
                )}
              </Message>
            ))}
          </MessageList>

          <MessageInput
            placeholder="Napisz wiadomość..."
            value={inputValue}
            onChange={(val) => setInputValue(val)}
            onSend={handleSendMessage}
            disabled={isStreaming}
            attachButton={false}
          />
        </ChatContainer>
      </MainContainer>
    </div>
  );
};
