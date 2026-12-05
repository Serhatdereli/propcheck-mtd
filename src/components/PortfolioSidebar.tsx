import type { ClientPortfolio, ReconciliationReport, TrafficLight } from '../types/mtd';
import { formatGBP } from '../engine/reconciler';
import { IconSearch, IconUpload } from './Icons';

interface PortfolioSidebarProps {
  portfolios: ClientPortfolio[];
  reportsById: Record<string, ReconciliationReport>;
  selectedId: string;
  filter: 'ALL' | TrafficLight;
  searchQuery: string;
  onSelect: (id: string) => void;
  onFilterChange: (f: 'ALL' | TrafficLight) => void;
  onSearchChange: (q: string) => void;
  onOpenUpload: () => void;
}

export function PortfolioSidebar({
  portfolios,
  reportsById,
  selectedId,
  filter,
  searchQuery,
  onSelect,
  onFilterChange,
  onSearchChange,
  onOpenUpload,
}: PortfolioSidebarProps) {
  const filtered = portfolios.filter((p) => {
    const rep = reportsById[p.id];
    if (filter !== 'ALL' && rep.trafficLight !== filter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hit =
        p.displayName.toLowerCase().includes(q) ||
        p.practiceRef.toLowerCase().includes(q) ||
        p.properties.some(
          (prop) =>
            prop.address.toLowerCase().includes(q) ||
            prop.borough.toLowerCase().includes(q) ||
            prop.lettingAgent.toLowerCase().includes(q)
        );
      if (!hit) return false;
    }
    return true;
  });

  return (
    <aside className="sidebar" aria-label="Practice Client Triage Queue">
      <div className="sidebar-header">
        <div className="sidebar-title-row">
          <h2 className="sidebar-title">Practice Triage Queue</h2>
          <button
            id="btn-open-csv-upload"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenUpload}
          >
            <IconUpload size={13} />
            Upload PDF/CSV
          </button>
        </div>

        <div className="search-wrap">
          <span className="search-icon">
            <IconSearch size={14} />
          </span>
          <input
            id="input-client-search"
            type="search"
            className="search-input"
            placeholder="Filter client, borough, agent…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="filter-row" role="group" aria-label="Filter by status">
          {(['ALL', 'RED', 'AMBER', 'GREEN'] as const).map((status) => {
            const count =
              status === 'ALL'
                ? portfolios.length
                : portfolios.filter((p) => reportsById[p.id].trafficLight === status).length;
            const label =
              status === 'ALL'
                ? 'All'
                : status === 'RED'
                  ? 'Variance'
                  : status === 'AMBER'
                    ? 'Tax Query'
                    : 'Ready';
            return (
              <button
                key={status}
                id={`filter-status-${status.toLowerCase()}`}
                type="button"
                className={`filter-btn ${filter === status ? 'active' : ''}`}
                onClick={() => onFilterChange(status)}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="client-list">
        {filtered.length === 0 ? (
          <div style={{ padding: '24px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
            No landlord portfolios match this filter.
          </div>
        ) : (
          filtered.map((client) => {
            const rep = reportsById[client.id];
            const openCount = rep.unresolvedRedCount + rep.unresolvedAmberCount;
            const badgeClass =
              rep.trafficLight === 'GREEN'
                ? 'badge-green'
                : rep.trafficLight === 'AMBER'
                  ? 'badge-amber'
                  : 'badge-red';
            const badgeLabel =
              rep.trafficLight === 'GREEN'
                ? 'Ready'
                : rep.trafficLight === 'AMBER'
                  ? `${openCount} ${openCount === 1 ? 'Query' : 'Queries'}`
                  : `${openCount} Action`;

            const matchPct =
              rep.totalExpectedStatements > 0
                ? Math.round((rep.pennyReconciledStatements / rep.totalExpectedStatements) * 100)
                : 0;

            return (
              <button
                key={client.id}
                id={`client-row-${client.id}`}
                type="button"
                className={`client-item ${selectedId === client.id ? 'selected' : ''}`}
                onClick={() => onSelect(client.id)}
              >
                <div className="client-item-top">
                  <div>
                    <div className="client-name">{client.displayName}</div>
                    <div className="client-ref mono">
                      {client.practiceRef} · {client.properties.length}{' '}
                      {client.properties.length === 1 ? 'flat' : 'flats'} ·{' '}
                      {client.owners.length === 1 ? 'Sole' : 'Joint'}
                    </div>
                  </div>
                  <span className={`badge ${badgeClass}`}>
                    <span className="badge-dot" />
                    {badgeLabel}
                  </span>
                </div>

                <div className="client-meta">
                  <span>
                    {rep.pennyReconciledStatements}/{rep.totalExpectedStatements} matched ({matchPct}%)
                  </span>
                  <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {formatGBP(rep.totalGrossRent)}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="sidebar-footer">
        <span>Navigate clients</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span className="kbd">↑</span>
          <span className="kbd">↓</span>
          <span style={{ marginLeft: 4 }}>Tabs</span>
          <span className="kbd">1</span>–<span className="kbd">4</span>
        </span>
      </div>
    </aside>
  );
}
