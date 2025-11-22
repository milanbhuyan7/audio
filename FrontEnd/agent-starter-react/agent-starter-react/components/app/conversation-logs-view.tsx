'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/livekit/button';

interface Message {
  timestamp: string;
  type: 'user' | 'bot';
  transcript?: string;
  response?: string;
  duration?: number;
}

interface ConversationSession {
  session_id: string;
  room_name: string;
  start_time: string;
  end_time?: string;
  total_duration?: number;
  config: {
    instructions: string;
    voice_id: string;
    language: string;
    llm_model: string;
  };
  messages: Message[];
}

export function ConversationLogsView() {
  const [sessions, setSessions] = useState<ConversationSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ConversationSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/conversation-logs', {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        },
      });
      const data = await response.json();
      setSessions(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error fetching conversation logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchSessions();
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleString();
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    return `${seconds.toFixed(2)}s`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-foreground">Loading conversation logs...</p>
      </div>
    );
  }

  if (selectedSession) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">Conversation Details</h1>
          <div className="flex gap-2">
            <Button variant="default" onClick={handleRefresh}>
              Refresh
            </Button>
            <Button onClick={() => setSelectedSession(null)}>Back to List</Button>
          </div>
        </div>

        {/* Session Configuration */}
        <div className="bg-muted rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">Session Configuration</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Session ID</p>
              <p className="text-foreground font-mono">{selectedSession.session_id}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Room Name</p>
              <p className="text-foreground">{selectedSession.room_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Start Time</p>
              <p className="text-foreground">{formatDate(selectedSession.start_time)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Duration</p>
              <p className="text-foreground">{formatDuration(selectedSession.total_duration)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">LLM Model</p>
              <p className="text-foreground">{selectedSession.config.llm_model}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Language</p>
              <p className="text-foreground">{selectedSession.config.language}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Voice ID</p>
              <p className="text-foreground font-mono text-xs">{selectedSession.config.voice_id}</p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Instructions</p>
            <p className="text-foreground text-sm mt-1">{selectedSession.config.instructions}</p>
          </div>
        </div>

        {/* Messages Table */}
        <div className="bg-background rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Time
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Speaker
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Message
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {selectedSession.messages.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                      No messages in this conversation
                    </td>
                  </tr>
                ) : (
                  selectedSession.messages.map((message, index) => (
                    <tr key={index} className="hover:bg-muted/50">
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            message.type === 'user'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200'
                              : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                          }`}
                        >
                          {message.type === 'user' ? 'User' : 'Bot'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">
                        {message.transcript || message.response}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {formatDuration(message.duration)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Conversation Logs</h1>
          <p className="text-muted-foreground">
            View all recorded conversation sessions (Last updated: {lastUpdate.toLocaleTimeString()})
          </p>
        </div>
        <Button onClick={handleRefresh} variant="default">
          <svg
            className="w-4 h-4 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Refresh
        </Button>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-muted rounded-lg p-12 text-center">
          <p className="text-muted-foreground">No conversation logs found</p>
          <p className="text-sm text-muted-foreground mt-2">
            Logs will appear here after you have conversations with the agent
          </p>
        </div>
      ) : (
        <div className="bg-background rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Start Time
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Room
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    LLM Model
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Language
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Messages
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Duration
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sessions.map((session) => (
                  <tr key={session.session_id} className="hover:bg-muted/50">
                    <td className="px-4 py-3 text-sm text-foreground">
                      {formatDate(session.start_time)}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground">{session.room_name}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {session.config.llm_model}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {session.config.language}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {session.messages.length}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {formatDuration(session.total_duration)}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => setSelectedSession(session)}
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
