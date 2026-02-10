export const metadata = {
  title: 'Sats Tracker — Every Dollar is Sats You Didn\'t Stack',
  description: 'Track spending in satoshis. See the Bitcoin opportunity cost of every purchase.',
  openGraph: {
    title: 'Sats Tracker',
    description: 'Every dollar is sats you didn\'t stack.',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  )
}
