import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { RouteError } from "@/components/layout/RouteError";
import Dashboard from "@/pages/Dashboard";
import Import from "@/pages/Import";
import MonthlyKpi from "@/pages/MonthlyKpi";
import Products from "@/pages/Products";
import CompanySales from "@/pages/CompanySales";
import CompanyCustomers from "@/pages/CompanyCustomers";
import CompanyReturns from "@/pages/CompanyReturns";
import Settings from "@/pages/Settings";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard />, errorElement: <RouteError /> },
      {
        path: "import",
        element: <Import />,
        errorElement: <RouteError />,
      },
      {
        path: "monthly-kpi",
        element: <MonthlyKpi />,
        errorElement: <RouteError />,
      },
      {
        path: "products",
        element: <Products />,
        errorElement: <RouteError />,
      },
      {
        path: "company-sales",
        element: <CompanySales />,
        errorElement: <RouteError />,
      },
      {
        path: "company-customers",
        element: <CompanyCustomers />,
        errorElement: <RouteError />,
      },
      {
        path: "company-returns",
        element: <CompanyReturns />,
        errorElement: <RouteError />,
      },
      {
        path: "settings",
        element: <Settings />,
        errorElement: <RouteError />,
      },
    ],
  },
]);
