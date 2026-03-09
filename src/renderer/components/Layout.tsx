import React from 'react';

interface LayoutProps {
    sidebar: React.ReactNode;
    topbar: React.ReactNode;
    children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ sidebar, topbar, children }) => {
    return (
        <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
            {/* Sidebar */}
            <aside className="w-64 flex-shrink-0 border-r border-border bg-sidebar overflow-y-auto">
                {sidebar}
            </aside>

            {/* Main Content Area */}
            <div className="flex flex-col flex-1 min-w-0">
                {/* Topbar */}
                <header className="h-14 border-bottom border-border flex items-center px-4 bg-card flex-shrink-0">
                    {topbar}
                </header>

                {/* Scrollable Content */}
                <main className="flex-1 overflow-y-auto overflow-x-hidden p-6">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
