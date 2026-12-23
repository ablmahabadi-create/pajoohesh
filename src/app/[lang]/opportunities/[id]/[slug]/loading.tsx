export default function Loading() {
  return (
    <div className="discovery-skeleton" role="status" aria-busy="true" aria-label="Loading details">
      <div className="skeleton skeleton-hero" />
      <div className="detail-layout">
        <div className="detail-main">
          <div className="skeleton skeleton-block" />
          <div className="skeleton skeleton-block" />
          <div className="skeleton skeleton-block" />
        </div>
        <div className="skeleton skeleton-sidebar" />
      </div>
    </div>
  );
}
