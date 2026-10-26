import { EdsSpinner } from "@ebrains/react";

import "../shell.css";

function ProgressIndicator() {
  return (
    <div className="flex items-center justify-center progress-indicator">
      {/* eds-spinner draws an overlay behind itself, filling its positioning context with
          --grey-light by default, which hides the app title and breadcrumbs while a route
          loads. This is used as an inline indicator, not a curtain, so it gets no backdrop. */}
      <EdsSpinner size="lg" background="transparent" />
    </div>
  );
}

export default ProgressIndicator;
