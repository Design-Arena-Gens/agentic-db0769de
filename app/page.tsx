'use client';

import { useCallback, useMemo, useState } from 'react';
import { CatalogAutomation } from '@/components/CatalogAutomation';
import { TaskBoard } from '@/components/TaskBoard';
import { VoiceConsole } from '@/components/VoiceConsole';
import {
  AgentTask,
  TaskCategory,
  VoiceAction,
  bootstrapTasks,
  summariseTasks
} from '@/lib/tasks';

const createTask = (title: string, category: TaskCategory, due?: string): AgentTask => ({
  id: `task-${Math.random().toString(36).slice(2, 8)}-${Date.now()}`,
  title,
  category,
  status: 'pending' as const,
  due
});

export default function HomePage() {
  const [tasks, setTasks] = useState<AgentTask[]>(bootstrapTasks);
  const [catalogQueued, setCatalogQueued] = useState(false);
  const [lastCatalogHint, setLastCatalogHint] = useState<string | null>(null);

  const handleVoiceAction = useCallback(
    (action: VoiceAction) => {
      switch (action.type) {
        case 'addTask':
          setTasks(prev => [createTask(action.payload.title, action.payload.category, action.payload.due), ...prev]);
          break;
        case 'completeTask': {
          const query = action.payload.query.toLowerCase();
          setTasks(prev => {
            if (!query) {
              const [first, ...rest] = prev;
              if (!first) return prev;
              return [{ ...first, status: 'done' as const }, ...rest];
            }
            let matched = false;
            const updated = prev.map(task => {
              if (task.title.toLowerCase().includes(query)) {
                matched = true;
                return { ...task, status: 'done' as const };
              }
              return task;
            });
            if (!matched) {
              return prev;
            }
            return updated;
          });
          break;
        }
        case 'statusReport':
          break;
        case 'catalogGenerate':
          setLastCatalogHint(
            catalogQueued
              ? 'Processing uploaded sheets — watch the catalog builder section for output.'
              : 'Upload the raw data and template to let Jarvis fill the catalog.'
          );
          break;
        default:
          break;
      }
    },
    [catalogQueued]
  );

  const handleTaskStatusChange = useCallback((id: string, status: AgentTask['status']) => {
    setTasks(prev => prev.map(task => (task.id === id ? { ...task, status } : task)));
  }, []);

  const handleCreateTask = useCallback(
    (task: { title: string; category: TaskCategory; due?: string }) => {
      setTasks(prev => [createTask(task.title, task.category, task.due), ...prev]);
    },
    []
  );

  const summary = useMemo(() => summariseTasks(tasks), [tasks]);

  return (
    <main className="container-max pb-20">
      <div className="py-12">
        <div className="glass-panel relative overflow-hidden p-10">
          <div className="absolute -left-40 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-primary-500/20 blur-3xl" />
          <div className="relative z-10 space-y-4">
            <span className="badge">Jarvis Studio</span>
            <h1 className="text-4xl font-semibold leading-tight text-slate-50 sm:text-5xl">
              Personal Voice AI for Daily Ops & Marketplace Catalog Automation
            </h1>
            <p className="max-w-2xl text-base text-slate-300">
              Speak to orchestrate tasks, plan the day, and auto-fill Amazon, Flipkart, Meesho, and Myntra listings from raw performance sheets. Upload your catalog data, and Jarvis crafts enriched listings ready for marketplace import.
            </p>
            <div className="flex flex-wrap items-center gap-3 text-sm text-primary-200">
              <span>✅ Daily agenda planning</span>
              <span>✅ Catalog sheet enrichment</span>
              <span>✅ Marketplace compliance hints</span>
            </div>
            <div className="glass-panel inline-flex items-center gap-3 rounded-full bg-slate-900/70 px-5 py-2 text-sm text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span>{summary}</span>
            </div>
            {lastCatalogHint && <p className="text-xs text-slate-400">{lastCatalogHint}</p>}
          </div>
        </div>
      </div>

      <div className="section-grid">
        <VoiceConsole
          tasks={tasks}
          catalogQueued={catalogQueued}
          onAction={handleVoiceAction}
        />
        <CatalogAutomation onQueueStatusChange={setCatalogQueued} />
      </div>

      <div className="mt-8">
        <TaskBoard
          tasks={tasks}
          onStatusChange={handleTaskStatusChange}
          onCreateTask={handleCreateTask}
        />
      </div>
    </main>
  );
}
