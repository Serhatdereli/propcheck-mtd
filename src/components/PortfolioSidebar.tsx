import type { ClientPortfolio, ReconciliationReport, TrafficLight } from '../types/mtd';
import { formatGBP } from '../engine/reconciler';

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
            + Upload PDF/CSV
          </button>
        </div>

        <input
          id="input-client-search"
          type="search"
          className="search-input"
          placeholder="Search client, borough, agent…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />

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
          <div style={{ padding: '20px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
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
                ? 'Ready to File'
                : rep.trafficLight === 'AMBER'
                  ? `${openCount} Tax ${openCount === 1 ? 'Query' : 'Queries'}`
                  : `${openCount} Action Req.`;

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
                      {client.properties.length === 1 ? 'property' : 'properties'}
                    </div>
                  </div>
                  <span className={`badge ${badgeClass}`}>
                    <span className="badge-dot" />
                    {badgeLabel}
                  </span>
                </div>

                <div className="client-meta">
                  <span>
                    {rep.pennyReconciledStatements}/{rep.totalExpectedStatements} stmts matched
                  </span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {formatGBP(rep.totalGrossRent)} gross
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
