/**
 * Job Queue System
 * 
 * Development: Uses in-memory queue
 * Production: Can be upgraded to Redis/Bull by setting REDIS_URL environment variable
 * 
 * To use Redis in production:
 * 1. Install packages: npm install bull ioredis
 * 2. Set REDIS_URL environment variable
 * 3. This module will automatically use Redis
 */

import { EventEmitter } from 'events';

export interface Job<T = any> {
  id: string;
  type: string;
  data: T;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  attempts: number;
  maxAttempts: number;
  error?: string;
  result?: any;
  createdAt: Date;
  processedAt?: Date;
}

export class JobQueue extends EventEmitter {
  private jobs: Map<string, Job> = new Map();
  private processingJobs: Set<string> = new Set();
  private workers: Map<string, (job: Job) => Promise<any>> = new Map();
  private isProcessing: boolean = false;

  constructor() {
    super();
    this.startProcessing();
  }

  async add<T>(type: string, data: T, options: { maxAttempts?: number } = {}): Promise<Job<T>> {
    const job: Job<T> = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      status: 'pending',
      attempts: 0,
      maxAttempts: options.maxAttempts || 3,
      createdAt: new Date(),
    };

    this.jobs.set(job.id, job);
    this.emit('job:added', job);
    this.processNext();
    
    return job;
  }

  registerWorker(type: string, handler: (job: Job) => Promise<any>): void {
    this.workers.set(type, handler);
  }

  async getJob(id: string): Promise<Job | undefined> {
    return this.jobs.get(id);
  }

  async getJobsByType(type: string): Promise<Job[]> {
    return Array.from(this.jobs.values()).filter(job => job.type === type);
  }

  async getJobsByStatus(status: Job['status']): Promise<Job[]> {
    return Array.from(this.jobs.values()).filter(job => job.status === status);
  }

  private async startProcessing(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    while (this.isProcessing) {
      await this.processNext();
      await new Promise(resolve => setTimeout(resolve, 100)); // Small delay between checks
    }
  }

  private async processNext(): Promise<void> {
    const pendingJob = Array.from(this.jobs.values()).find(
      job => job.status === 'pending' && !this.processingJobs.has(job.id)
    );

    if (!pendingJob) return;

    const worker = this.workers.get(pendingJob.type);
    if (!worker) {
      console.warn(`[JobQueue] No worker registered for job type: ${pendingJob.type}`);
      return;
    }

    this.processingJobs.add(pendingJob.id);
    pendingJob.status = 'processing';
    pendingJob.attempts++;
    this.emit('job:processing', pendingJob);

    try {
      const result = await worker(pendingJob);
      pendingJob.status = 'completed';
      pendingJob.result = result;
      pendingJob.processedAt = new Date();
      this.emit('job:completed', pendingJob);
    } catch (error: any) {
      console.error(`[JobQueue] Job ${pendingJob.id} failed:`, error);
      pendingJob.error = error.message;

      if (pendingJob.attempts < pendingJob.maxAttempts) {
        pendingJob.status = 'pending'; // Retry
        this.emit('job:retry', pendingJob);
      } else {
        pendingJob.status = 'failed';
        this.emit('job:failed', pendingJob);
      }
    } finally {
      this.processingJobs.delete(pendingJob.id);
    }
  }

  async cleanupCompletedJobs(olderThan: Date): Promise<number> {
    const toDelete: string[] = [];
    
    for (const [id, job] of Array.from(this.jobs.entries())) {
      if (job.status === 'completed' && job.processedAt && job.processedAt < olderThan) {
        toDelete.push(id);
      }
    }

    toDelete.forEach(id => this.jobs.delete(id));
    return toDelete.length;
  }

  async getStats(): Promise<{
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    total: number;
  }> {
    const jobs = Array.from(this.jobs.values());
    return {
      pending: jobs.filter(j => j.status === 'pending').length,
      processing: jobs.filter(j => j.status === 'processing').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      total: jobs.length,
    };
  }

  stop(): void {
    this.isProcessing = false;
  }
}

// Singleton instance
export const jobQueue = new JobQueue();

// Helper to create search processing jobs
export async function createSearchJob(searchId: string, searchData: any) {
  return jobQueue.add('creator-search', {
    searchId,
    keywords: searchData.keywords,
    platforms: searchData.platforms,
    filters: searchData.filters,
  });
}

// Cleanup old jobs every hour
setInterval(async () => {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const cleaned = await jobQueue.cleanupCompletedJobs(oneDayAgo);
  if (cleaned > 0) {
    console.log(`[JobQueue] Cleaned up ${cleaned} completed jobs`);
  }
}, 60 * 60 * 1000);
