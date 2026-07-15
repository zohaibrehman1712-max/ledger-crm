import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import ClientProfile from "./pages/ClientProfile";
import Pipeline from "./pages/Pipeline";
import Meetings from "./pages/Meetings";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import CompanySettings from "./pages/CompanySettings";
import Documents from "./pages/Documents";
import Invoices from "./pages/Invoices";
import InvoiceNew from "./pages/InvoiceNew";
import InvoiceDetail from "./pages/InvoiceDetail";
import Quotes from "./pages/Quotes";
import QuoteNew from "./pages/QuoteNew";
import QuoteDetail from "./pages/QuoteDetail";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/clients/:id" element={<ClientProfile />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="/meetings" element={<Meetings />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />

        {/* Admin-only */}
        <Route path="/company" element={<AdminRoute><CompanySettings /></AdminRoute>} />
        <Route path="/documents" element={<AdminRoute><Documents /></AdminRoute>} />
        <Route path="/invoices" element={<AdminRoute><Invoices /></AdminRoute>} />
        <Route path="/invoices/new" element={<AdminRoute><InvoiceNew /></AdminRoute>} />
        <Route path="/invoices/:id" element={<AdminRoute><InvoiceDetail /></AdminRoute>} />
        <Route path="/quotes" element={<AdminRoute><Quotes /></AdminRoute>} />
        <Route path="/quotes/new" element={<AdminRoute><QuoteNew /></AdminRoute>} />
        <Route path="/quotes/:id" element={<AdminRoute><QuoteDetail /></AdminRoute>} />
      </Route>
    </Routes>
  );
}
