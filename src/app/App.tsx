import { RouterProvider } from "react-router-dom";
import { ThemeProvider } from "./providers/ThemeProvider";
import { QueryProvider } from "./providers/QueryProvider";
import { PeriodProvider } from "./providers/PeriodProvider";
import { router } from "./router";

export function App() {
  return (
    <ThemeProvider>
      <QueryProvider>
        <PeriodProvider>
          <RouterProvider router={router} />
        </PeriodProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
