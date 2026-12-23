/** Loading skeleton shared by the discovery routes (shown during navigation). */
export function DiscoverySkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="discovery-skeleton" role="status" aria-busy="true" aria-label="Loading results">
      <div className="skeleton skeleton-bar" />
      <div className="discovery-skeleton__layout">
        <div className="skeleton skeleton-aside" />
        <div className="discovery-skeleton__main">
          <div className="skeleton skeleton-toolbar" />
          <div className="discovery-skeleton__grid">
            {Array.from({ length: rows }).map((_, index) => (
              <div className="skeleton skeleton-card" key={index}>
                <span className="skeleton skeleton-line is-short" />
                <span className="skeleton skeleton-line is-title" />
                <span className="skeleton skeleton-line" />
                <span className="skeleton skeleton-line is-short" />
                <span className="skeleton skeleton-line is-short" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
