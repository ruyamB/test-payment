import "./globals.css";

export const metadata = {
  title: "PayUP - Neumorphic Expense Tracker",
  description: "A highly unique Neumorphic payment note tracker powered by real-time Natural Language Processing (NLP) parsing."
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>{children}</body>
    </html>
  );
}
