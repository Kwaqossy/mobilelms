/**
 * AI Agent Service
 * Handles communication with AI Agent API with streaming support
 *
 * API Endpoints:
 * - POST /ask - standard request/response
 * - GET /ask/stream - SSE streaming (query params)
 * - GET /tasks - list available tasks
 * - POST /tasks/{id}/run - run specific task
 * - POST /feedback - submit feedback
 * - GET /health - health check
 */

// Direct HTTPS connection
const AI_BASE_URL = import.meta.env.VITE_AI_API_URL || 'https://host-31.172.188.3.static.3s.pl';
const AI_BEARER_TOKEN = import.meta.env.VITE_AI_BEARER_TOKEN || 'q3CzHNOssn+ByqbEmUmcLVhQe2GSotDatq74gdRfD1M=';

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface AITask {
  id: string;
  name: string;
  description: string;
  parameters?: string[];
  file?: string;
}

export interface AIConversation {
  id: string;
  title: string;
  messages: AIMessage[];
  taskId?: string;
  sessionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullResponse: string) => void;
  onError: (error: Error) => void;
  onToolCall?: (tool: string, args: any) => void;
  onToolResult?: (tool: string, result: any) => void;
}

class AIAgentService {
  private headers: HeadersInit = {
    'Authorization': `Bearer ${AI_BEARER_TOKEN}`,
    'Content-Type': 'application/json',
  };

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${AI_BASE_URL}/health`, {
        method: 'GET',
        mode: 'cors',
      });
      return response.ok;
    } catch (error) {
      console.error('AI Agent health check failed:', error);
      return true; // Assume online if can't check
    }
  }

  /**
   * Get available tasks
   */
  async getTasks(): Promise<AITask[]> {
    try {
      const response = await fetch(`${AI_BASE_URL}/tasks`);
      if (!response.ok) throw new Error('Failed to fetch tasks');
      const data = await response.json();
      // API returns {tasks: [...]}
      return Array.isArray(data) ? data : (data.tasks || []);
    } catch (error) {
      console.error('Failed to fetch AI tasks:', error);
      return [];
    }
  }

  /**
   * Send message with SSE streaming response
   * API uses GET /ask/stream with query parameters
   */
  async askStream(
    message: string,
    callbacks: StreamCallbacks,
    sessionId?: string
  ): Promise<void> {
    try {
      // Build URL with query params (API uses GET)
      const params = new URLSearchParams({
        message: message,
      });
      if (sessionId) {
        params.append('session_id', sessionId);
      }

      const response = await fetch(`${AI_BASE_URL}/ask/stream?${params.toString()}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${AI_BEARER_TOKEN}`,
          'Accept': 'text/event-stream',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`AI request failed: ${response.status} - ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let fullResponse = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          callbacks.onComplete(fullResponse);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();

            if (data === '[DONE]') {
              callbacks.onComplete(fullResponse);
              return;
            }

            try {
              const parsed = JSON.parse(data);

              // Handle different SSE event types based on API format
              if (parsed.event === 'thinking') {
                // AI is processing - can show indicator
              } else if (parsed.event === 'tool_call' && callbacks.onToolCall) {
                callbacks.onToolCall(parsed.name, parsed.args);
              } else if (parsed.event === 'tool_result' && callbacks.onToolResult) {
                callbacks.onToolResult(parsed.name, parsed.output);
              } else if (parsed.event === 'response') {
                // Response event with content field
                const responseText = parsed.content || parsed.response || parsed.reply || '';
                fullResponse = responseText;
                callbacks.onToken(responseText);
              } else if (parsed.event === 'done') {
                callbacks.onComplete(fullResponse);
                return;
              } else if (parsed.event === 'session') {
                // Session ID - can store for later
              } else if (parsed.token) {
                // Token-by-token streaming
                fullResponse += parsed.token;
                callbacks.onToken(parsed.token);
              } else if (parsed.chunk) {
                // Chunk streaming
                fullResponse += parsed.chunk;
                callbacks.onToken(parsed.chunk);
              } else if (parsed.content) {
                // Direct content
                fullResponse = parsed.content;
                callbacks.onToken(parsed.content);
              }
            } catch (e) {
              // Not JSON - might be raw text chunk
              if (data && !data.startsWith('{')) {
                fullResponse += data;
                callbacks.onToken(data);
              }
            }
          } else if (line.startsWith('event: ')) {
            // SSE event type line - handle if needed
          }
        }
      }
    } catch (error) {
      console.error('AI streaming error:', error);
      callbacks.onError(error as Error);
    }
  }

  /**
   * Send message without streaming (fallback)
   * API uses POST /ask
   */
  async ask(
    message: string,
    sessionId?: string
  ): Promise<{ reply: string; sessionId: string }> {
    try {
      const response = await fetch(`${AI_BASE_URL}/ask`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({
          message: message,
          session_id: sessionId || '',
          user: '',
          user_id: '',
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`AI request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return {
        reply: data.reply || '',
        sessionId: data.session || '',
      };
    } catch (error) {
      console.error('AI request error:', error);
      throw error;
    }
  }

  /**
   * Run specific task
   */
  async runTask(taskId: string, parameters: Record<string, string> = {}): Promise<any> {
    try {
      const response = await fetch(`${AI_BASE_URL}/tasks/${taskId}/run`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({
          parameters: parameters,
          summary: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`Task execution failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Task execution error:', error);
      throw error;
    }
  }

  /**
   * Send feedback for a response
   */
  async sendFeedback(
    sessionId: string,
    messageIdx: number,
    rating: 'positive' | 'negative',
    comment?: string
  ): Promise<void> {
    try {
      await fetch(`${AI_BASE_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          message_idx: messageIdx,
          rating: rating,
          comment: comment || null,
        }),
      });
    } catch (error) {
      console.error('Failed to send feedback:', error);
    }
  }
}

export const aiAgentService = new AIAgentService();
