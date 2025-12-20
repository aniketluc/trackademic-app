import ApplicationRouter from "@/ApplicationRouter";
import { ThemeProvider } from "@/components/theme-provider";

const App = () => {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <ApplicationRouter />
    </ThemeProvider>
  );
};

export default App;
