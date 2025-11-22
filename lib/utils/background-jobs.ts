// Background job utilities for pickup monitoring and other scheduled tasks

import { pickupMonitoringService } from '../services/pickup-monitoring-service';

export class BackgroundJobManager {
  private intervals: Map<string, NodeJS.Timeout> = new Map();
  private isRunning = false;

  /**
   * Starts all background jobs
   */
  start(): void {
    if (this.isRunning) {
      console.log('Background jobs are already running');
      return;
    }

    this.isRunning = true;
    console.log('Starting background jobs...');

    // Initialize pickup monitoring for existing active orders
    this.initializePickupMonitoring();

    // Start periodic pickup monitoring job (every 2 minutes)
    this.startPickupMonitoringJob();

    console.log('Background jobs started successfully');
  }

  /**
   * Stops all background jobs
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('Background jobs are not running');
      return;
    }

    console.log('Stopping background jobs...');

    // Clear all intervals
    for (const [jobName, interval] of this.intervals) {
      clearInterval(interval);
      console.log(`Stopped ${jobName} job`);
    }

    this.intervals.clear();
    this.isRunning = false;

    // Cleanup pickup monitoring service
    pickupMonitoringService.cleanup();

    console.log('Background jobs stopped successfully');
  }

  /**
   * Restarts all background jobs
   */
  restart(): void {
    this.stop();
    setTimeout(() => this.start(), 1000); // Wait 1 second before restarting
  }

  /**
   * Gets status of background jobs
   */
  getStatus(): { isRunning: boolean; activeJobs: string[] } {
    return {
      isRunning: this.isRunning,
      activeJobs: Array.from(this.intervals.keys())
    };
  }

  private async initializePickupMonitoring(): Promise<void> {
    try {
      await pickupMonitoringService.initializeActiveMonitoring();
    } catch (error) {
      console.error('Error initializing pickup monitoring:', error);
    }
  }

  private startPickupMonitoringJob(): void {
    const jobName = 'pickup-monitoring';
    
    // Run immediately
    this.runPickupMonitoringJob();

    // Then run every 2 minutes
    const interval = setInterval(() => {
      this.runPickupMonitoringJob();
    }, 2 * 60 * 1000); // 2 minutes

    this.intervals.set(jobName, interval);
    console.log(`Started ${jobName} job (runs every 2 minutes)`);
  }

  private async runPickupMonitoringJob(): Promise<void> {
    try {
      await pickupMonitoringService.runBackgroundMonitoring();
    } catch (error) {
      console.error('Error in pickup monitoring job:', error);
    }
  }
}

// Export singleton instance
export const backgroundJobManager = new BackgroundJobManager();

// Auto-start background jobs in production
if (process.env.NODE_ENV === 'production') {
  // Start jobs after a short delay to ensure database is ready
  setTimeout(() => {
    backgroundJobManager.start();
  }, 5000);
}

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, stopping background jobs...');
  backgroundJobManager.stop();
});

process.on('SIGINT', () => {
  console.log('Received SIGINT, stopping background jobs...');
  backgroundJobManager.stop();
});