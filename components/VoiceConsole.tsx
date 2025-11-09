'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSpeechAgent } from '@/hooks/useSpeechAgent';
import {
  AgentTask,
  TaskContext,
  VoiceAction,
  interpretVoiceCommand,
  summariseTasks
} from '@/lib/tasks';

type VoiceConsoleProps = {
  tasks: AgentTask[];
  catalogQueued: boolean;
  onAction: (action: VoiceAction) => void;
};

type ConversationMessage = {
  role: 'assistant' | 'user';
  text: string;
  timestamp: number;
};

export const VoiceConsole = ({ tasks, catalogQueued, onAction }: VoiceConsoleProps) => {
  const taskContext: TaskContext = useMemo(
    () => ({
      tasks,
      catalogQueued
    }),
    [tasks, catalogQueued]
  );

  const [conversation, setConversation] = useState<ConversationMessage[]>([
    {
      role: 'assistant',
      text: 'Jarvis online. Tap the mic and tell me what you need — from daily planning to catalog automation.',
      timestamp: Date.now()
    }
  ]);

  const appendMessage = useCallback((message: ConversationMessage) => {
    setConversation(prev => [...prev.slice(-20), message]);
  }, []);

  const [commandQueue, setCommandQueue] = useState<string[]>([]);

  const speechAgent = useSpeechAgent({
    onTranscript: transcript => {
      if (!transcript) return;
      setCommandQueue(prev => [...prev, transcript]);
    }
  });

  const { status, isSupported, error, startListening, stopListening, speak } = speechAgent;

  useEffect(() => {
    if (commandQueue.length === 0) return;
    const [command, ...rest] = commandQueue;
    setCommandQueue(rest);
    appendMessage({ role: 'user', text: command, timestamp: Date.now() });
    const interpretation = interpretVoiceCommand(command, taskContext);
    onAction(interpretation.action);
    appendMessage({ role: 'assistant', text: interpretation.agentResponse, timestamp: Date.now() });
    speak(interpretation.agentResponse);
  }, [appendMessage, commandQueue, onAction, speak, taskContext]);

  const statusBadge = useMemo(() => {
    switch (status) {
      case 'listening':
        return 'LISTENING';
      case 'thinking':
        return 'PROCESSING';
      case 'error':
        return 'ERROR';
      default:
        return 'IDLE';
    }
  }, [status]);

  const handleStatusReport = useCallback(() => {
    const summary = summariseTasks(tasks);
    appendMessage({ role: 'assistant', text: summary, timestamp: Date.now() });
    speak(summary);
  }, [appendMessage, speak, tasks]);

  return (
    <section className="card">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="badge">Voice Agent</p>
          <h2 className="text-2xl font-semibold tracking-tight">Jarvis Console</h2>
          <p className="mt-1 text-sm text-slate-400">
            Hands-free commands to schedule tasks, drive catalog fills, and sync marketplace work.
          </p>
        </div>
        <div className="text-xs font-semibold text-primary-300">{statusBadge}</div>
      </header>

      <div className="chat-scroll">
        {conversation.map(message => (
          <div
            key={message.timestamp + message.role}
            className={`flex ${message.role === 'assistant' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-5 shadow-sm ${
                message.role === 'assistant'
                  ? 'bg-slate-800/80 text-slate-100'
                  : 'bg-primary-500 text-white'
              }`}
            >
              {message.text}
            </div>
          </div>
        ))}
      </div>

      <footer className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="button"
          onClick={startListening}
          disabled={!isSupported || status === 'listening'}
        >
          {status === 'listening' ? 'Listening…' : 'Tap to Speak'}
        </button>
        <button
          type="button"
          className="button bg-slate-700 hover:bg-slate-600"
          onClick={stopListening}
        >
          Stop
        </button>
        <button
          type="button"
          className="button bg-slate-800 hover:bg-slate-700"
          onClick={handleStatusReport}
        >
          Daily Summary
        </button>
        {!isSupported && (
          <span className="text-xs text-amber-400">
            Voice control requires Chrome Desktop or any browser with Web Speech API.
          </span>
        )}
        {error && <span className="text-xs text-rose-400">{error}</span>}
      </footer>
    </section>
  );
};
