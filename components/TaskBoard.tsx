'use client';

import { FormEvent, useState } from 'react';
import { AgentTask, TaskCategory, TaskStatus } from '@/lib/tasks';

type TaskBoardProps = {
  tasks: AgentTask[];
  onStatusChange: (id: string, status: TaskStatus) => void;
  onCreateTask: (task: { title: string; category: TaskCategory; due?: string }) => void;
};

const categoryLabels: Record<TaskCategory, string> = {
  catalog: 'Catalog Ops',
  operations: 'Operations',
  personal: 'Personal'
};

const statusPalette: Record<TaskStatus, string> = {
  pending: 'bg-slate-800 text-slate-200',
  'in-progress': 'bg-amber-500/20 text-amber-200',
  done: 'bg-emerald-500/20 text-emerald-200'
};

export const TaskBoard = ({ tasks, onStatusChange, onCreateTask }: TaskBoardProps) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('catalog');
  const [due, setDue] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;
    onCreateTask({ title: title.trim(), category, due: due || undefined });
    setTitle('');
    setDue('');
  };

  return (
    <section className="card space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="badge">Daily Control</p>
          <h2 className="section-title text-2xl text-primary-100">Mission Control</h2>
          <p className="text-sm text-slate-400">
            Track fulfilment and catalog automation tasks. Voice commands sync here instantly.
          </p>
        </div>
        <span className="text-xs text-slate-500">{tasks.length} tracked tasks</span>
      </header>

      <form
        onSubmit={handleSubmit}
        className="glass-panel flex w-full flex-col gap-3 rounded-2xl border border-dashed border-primary-500/40 bg-primary-500/5 p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            placeholder="Add a new task e.g. Finalise Amazon bullet points"
            value={title}
            onChange={event => setTitle(event.target.value)}
          />
          <select
            className="input sm:w-40"
            value={category}
            onChange={event => setCategory(event.target.value as TaskCategory)}
          >
            {Object.entries(categoryLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="input sm:w-36"
            value={due}
            onChange={event => setDue(event.target.value)}
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="button">
            Add Task
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {tasks.map(task => (
          <article
            key={task.id}
            className="flex flex-col gap-3 rounded-2xl border border-slate-800/70 bg-slate-900/40 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                <span className={`tag ${statusPalette[task.status]}`}>{task.status}</span>
                <span className="tag bg-primary-500/20 text-primary-100">{categoryLabels[task.category]}</span>
                {task.due && <span className="tag bg-slate-700/60 text-slate-200">Due {task.due}</span>}
              </div>
              <p className="mt-2 text-base font-medium text-slate-100">{task.title}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="button bg-emerald-500 hover:bg-emerald-400"
                onClick={() => onStatusChange(task.id, 'done')}
              >
                Mark Done
              </button>
              <button
                type="button"
                className="button bg-amber-500 hover:bg-amber-400"
                onClick={() => onStatusChange(task.id, 'in-progress')}
              >
                In Progress
              </button>
              <button
                type="button"
                className="button bg-slate-700 hover:bg-slate-600"
                onClick={() => onStatusChange(task.id, 'pending')}
              >
                Reset
              </button>
            </div>
          </article>
        ))}
        {tasks.length === 0 && (
          <div className="rounded-2xl border border-slate-800/70 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
            No tasks yet. Ask Jarvis to add one or use the form above.
          </div>
        )}
      </div>
    </section>
  );
};
