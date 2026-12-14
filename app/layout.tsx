import "./style.css";
export const metadata = {
  title: "Float • Stellar Testnet",
  description: "Money with a place to go.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="float">{children}</body>
    </html>
  );
}
