/**
 * Sync Status Service — Phase 3: Scientific Validation Badging
 * 
 * Provides frontend utilities for:
 * - Polling the backend sync status endpoint
 * - Triggering deep online synchronization
 * - Determining data source badges for result cards
 */

export type DataSourceType = 'online_verified' | 'offline_cached' | 'unknown';
export type SyncHealthStatus = 'healthy' | 'stale' | 'offline_only';

export interface SyncStatus {
  sync_available: boolean;
  last_sync_timestamp: string;
  total_online_records: number;
  total_offline_records: number;
  faiss_index_size: number;
  online_sources: string[];
  sync_health: SyncHealthStatus;
}

export interface SyncTriggerPayload {
  query: string;
  sources?: string[];
}

export interface SyncTriggerResponse {
  task_id: string;
  status: string;
  message: string;
}

/**
 * Fetch the current platform synchronization status.
 */
export async function fetchSyncStatus(): Promise<SyncStatus> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/v1/sync/status`);

  if (!response.ok) {
    // Graceful fallback for offline-only environments
    return {
      sync_available: false,
      last_sync_timestamp: 'never',
      total_online_records: 0,
      total_offline_records: 0,
      faiss_index_size: 0,
      online_sources: [],
      sync_health: 'offline_only'
    };
  }

  return response.json() as Promise<SyncStatus>;
}

/**
 * Trigger a deep online synchronization for a given research query.
 */
export async function triggerDeepSync(payload: SyncTriggerPayload): Promise<SyncTriggerResponse> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/v1/sync/trigger`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to trigger sync: ${errorText}`);
  }

  return response.json() as Promise<SyncTriggerResponse>;
}

/**
 * Determines the human-readable label and color scheme for a data source badge.
 */
export function getDataSourceBadgeConfig(source: DataSourceType): {
  label: string;
  description: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  glowColor: string;
  icon: 'shield' | 'database' | 'help';
} {
  switch (source) {
    case 'online_verified':
      return {
        label: 'Online Verified',
        description: 'Result sourced from live public biomedical APIs (PubMed, ClinicalTrials.gov, GEO)',
        colorClass: 'text-emerald-400',
        bgClass: 'bg-emerald-500/10',
        borderClass: 'border-emerald-500/25',
        glowColor: 'rgba(16, 185, 129, 0.15)',
        icon: 'shield'
      };
    case 'offline_cached':
      return {
        label: 'Offline Cached',
        description: 'Result served from local SQLite/FAISS cache for maximum speed and privacy',
        colorClass: 'text-cyan-400',
        bgClass: 'bg-cyan-500/10',
        borderClass: 'border-cyan-500/25',
        glowColor: 'rgba(6, 182, 212, 0.15)',
        icon: 'database'
      };
    default:
      return {
        label: 'Unknown',
        description: 'Data source could not be determined',
        colorClass: 'text-slate-400',
        bgClass: 'bg-slate-500/10',
        borderClass: 'border-slate-500/25',
        glowColor: 'rgba(100, 116, 139, 0.1)',
        icon: 'help'
      };
  }
}

/**
 * Determines the sync health indicator config for the dashboard header.
 */
export function getSyncHealthConfig(health: SyncHealthStatus): {
  label: string;
  description: string;
  dotColor: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
} {
  switch (health) {
    case 'healthy':
      return {
        label: 'Synced',
        description: 'Online data is fresh (last sync < 24h)',
        dotColor: 'bg-emerald-500',
        textColor: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/25'
      };
    case 'stale':
      return {
        label: 'Stale',
        description: 'Online data may be outdated (last sync > 24h)',
        dotColor: 'bg-amber-500',
        textColor: 'text-amber-400',
        bgColor: 'bg-amber-500/10',
        borderColor: 'border-amber-500/25'
      };
    case 'offline_only':
      return {
        label: 'Offline Only',
        description: 'All results served from local cache. Trigger sync for fresh data.',
        dotColor: 'bg-slate-500',
        textColor: 'text-slate-400',
        bgColor: 'bg-slate-500/10',
        borderColor: 'border-slate-500/25'
      };
  }
}
