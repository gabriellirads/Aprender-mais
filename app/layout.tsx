import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Aprende+ | Encontre professores particulares",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
