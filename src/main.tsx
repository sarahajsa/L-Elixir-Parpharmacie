import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import ClientApp from "./ClientApp.tsx";
import StockApp from "./StockApp.tsx";
import "./index.css";

const shell = import.meta.env.VITE_APP_SHELL ?? "full";

const Root = () => {
  if (shell === "client") return <ClientApp />;
  if (shell === "stock") return <StockApp />;
  return <App />;
};

createRoot(document.getElementById("root")!).render(<Root />);
