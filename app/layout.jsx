import "./globals.css";

export const metadata = {
  title: "BRIMS Heritage Resource Centre | Heritage, Preserved",
  description:
    "Connect with BRIMS Heritage Resource Centre in Janda, Namugongo, Uganda. Save our contact details, see our next public appearance and browse event posters."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
