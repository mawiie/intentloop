import { formatDateTime } from "@/lib/utils";
import type { PlanVersion } from "@/lib/types/domain";

export function VersionHistory({ versions }: { versions: PlanVersion[] }) {
  return (
    <div className="section-block stack">
      <div className="section-header" style={{ marginBottom: 0 }}>
        <div>
          <h3 style={{ margin: 0 }}>Version history</h3>
          <p className="muted" style={{ marginBottom: 0 }}>
            Revision is expected. Treat each version as a sharper draft.
          </p>
        </div>
      </div>

      <ul className="plan-list">
        {versions.length ? (
          versions.map((version) => (
            <li key={version.id} className="plan-item">
              <strong>v{version.version}</strong> · {version.summary}
              <br />
              <span className="subtle">{formatDateTime(version.createdAt)}</span>
            </li>
          ))
        ) : (
          <li className="plan-item">No saved revisions yet.</li>
        )}
      </ul>
    </div>
  );
}
