export const metadata = {
  title: 'Messaging Platform API',
  description: 'Multi-tenant messaging REST API assignment'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
