export const metadata = {
    title: 'InvesTool Mobile',
    viewport: {
        width: 'device-width',
        initialScale: 1,
        maximumScale: 1,
        userScalable: false,
        viewportFit: 'cover'
    }
};

export default function MobileLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="mobile-app-root" style={{
            width: '100vw',
            height: '100vh',
            overflow: 'hidden',
            background: 'var(--bg-app)', // Use same theme variables
            color: 'var(--text-primary)',
            display: 'flex',
            flexDirection: 'column'
        }}>
            {children}
        </div>
    );
}
