/**
 * Chat Store
 * Manages AI chat state, conversations, and message history
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AIMessage, AIConversation, AITask } from '../services/aiAgent';

interface ChatState {
  // UI State
  isChatOpen: boolean;
  isLoading: boolean;
  isStreaming: boolean;

  // Conversations
  conversations: AIConversation[];
  currentConversationId: string | null;

  // Tasks
  availableTasks: AITask[];
  selectedTaskId: string | null;

  // Actions
  toggleChat: () => void;
  openChat: () => void;
  closeChat: () => void;

  // Conversation management
  createConversation: (title?: string, taskId?: string) => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  getCurrentConversation: () => AIConversation | null;

  // Message management
  addMessage: (conversationId: string, message: AIMessage) => void;
  updateLastMessage: (conversationId: string, content: string) => void;
  clearCurrentConversation: () => void;

  // Task management
  setAvailableTasks: (tasks: AITask[]) => void;
  selectTask: (taskId: string | null) => void;

  // Loading states
  setLoading: (loading: boolean) => void;
  setStreaming: (streaming: boolean) => void;
}

// Helper to ensure array type
const ensureArray = <T>(value: unknown): T[] => {
  return Array.isArray(value) ? value : [];
};

export const useChatStore = create<ChatState>()(
  persist(
    (set: any, get: any): ChatState => ({
      // Initial state
      isChatOpen: false,
      isLoading: false,
      isStreaming: false,
      conversations: [],
      currentConversationId: null,
      availableTasks: [],
      selectedTaskId: null,

      // UI Actions
      toggleChat: () => set((state: ChatState) => ({ isChatOpen: !state.isChatOpen })),
      openChat: () => set({ isChatOpen: true }),
      closeChat: () => set({ isChatOpen: false }),

      // Conversation Management
      createConversation: (title?: string, taskId?: string) => {
        const id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newConversation: AIConversation = {
          id,
          title: title || 'Nowa rozmowa',
          messages: [],
          taskId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        set((state: ChatState) => ({
          conversations: [newConversation, ...ensureArray<AIConversation>(state.conversations)],
          currentConversationId: id,
        }));

        return id;
      },

      selectConversation: (id: string) => {
        set({ currentConversationId: id });
      },

      deleteConversation: (id: string) => {
        set((state: ChatState) => {
          const conversations = ensureArray<AIConversation>(state.conversations);
          const filtered = conversations.filter((c: AIConversation) => c.id !== id);
          const newCurrentId =
            state.currentConversationId === id
              ? filtered[0]?.id || null
              : state.currentConversationId;

          return {
            conversations: filtered,
            currentConversationId: newCurrentId,
          };
        });
      },

      getCurrentConversation: () => {
        const state = get();
        const conversations = ensureArray<AIConversation>(state.conversations);
        return (
          conversations.find(
            (c: AIConversation) => c.id === state.currentConversationId
          ) || null
        );
      },

      // Message Management
      addMessage: (conversationId: string, message: AIMessage) => {
        set((state: ChatState) => ({
          conversations: ensureArray<AIConversation>(state.conversations).map((conv: AIConversation) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  messages: [...conv.messages, message],
                  updatedAt: new Date(),
                  // Auto-update title from first user message
                  title:
                    conv.messages.length === 0 && message.role === 'user'
                      ? message.content.substring(0, 50) +
                        (message.content.length > 50 ? '...' : '')
                      : conv.title,
                }
              : conv
          ),
        }));
      },

      updateLastMessage: (conversationId: string, content: string) => {
        set((state: ChatState) => ({
          conversations: ensureArray<AIConversation>(state.conversations).map((conv: AIConversation) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  messages: conv.messages.map((msg: AIMessage, idx: number) =>
                    idx === conv.messages.length - 1
                      ? { ...msg, content }
                      : msg
                  ),
                  updatedAt: new Date(),
                }
              : conv
          ),
        }));
      },

      clearCurrentConversation: () => {
        const state = get();
        if (!state.currentConversationId) return;

        set((prevState: ChatState) => ({
          conversations: ensureArray<AIConversation>(prevState.conversations).map((conv: AIConversation) =>
            conv.id === state.currentConversationId
              ? { ...conv, messages: [], updatedAt: new Date() }
              : conv
          ),
        }));
      },

      // Task Management
      setAvailableTasks: (tasks: AITask[]) => {
        set({ availableTasks: tasks });
      },

      selectTask: (taskId: string | null) => {
        set({ selectedTaskId: taskId });
      },

      // Loading States
      setLoading: (loading: boolean) => set({ isLoading: loading }),
      setStreaming: (streaming: boolean) => set({ isStreaming: streaming }),
    }),
    {
      name: 'ai-chat-storage',
      // Only persist conversations and tasks, not UI state
      partialize: (state) => ({
        conversations: state.conversations,
        availableTasks: state.availableTasks,
        selectedTaskId: state.selectedTaskId,
      }),
      // Migrate/validate stored data on load
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Ensure arrays are valid
          state.conversations = ensureArray(state.conversations);
          state.availableTasks = ensureArray(state.availableTasks);
        }
      },
    }
  )
);
