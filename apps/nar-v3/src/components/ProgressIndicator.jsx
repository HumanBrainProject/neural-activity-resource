import { Box } from "@mui/material";
import { EdsSpinner } from "@ebrains/react";

function ProgressIndicator() {
  return (
    <Box justifyContent="center" display="flex" alignItems="center" minHeight="100vh">
      {/* eds-spinner draws an overlay behind itself, filling its positioning context with
          --grey-light by default, which hides the app title and breadcrumbs while a route
          loads. This is used as an inline indicator, not a curtain, so it gets no backdrop. */}
      <EdsSpinner size="lg" background="transparent" />
    </Box>
  );
}

export default ProgressIndicator;
