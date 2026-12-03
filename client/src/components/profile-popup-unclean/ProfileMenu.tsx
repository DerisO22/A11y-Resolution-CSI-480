import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';

const DEFAULT_AVATAR =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Ccircle cx='20' cy='20' r='20' fill='%231557b0'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%23ffffff'/%3E%3Cpath d='M7 34c2-7 8-10 13-10s11 3 13 10' fill='%23ffffff'/%3E%3C/svg%3E";

export interface ProfileUser {
    username: string;
}

export interface ProfileMenuProps {
    user: ProfileUser | null;
    theme: 'light' | 'dark';
    onToggleTheme?: () => void;
    onLogin?: () => void;
    onLogout?: () => void | Promise<void>;
    avatarSrc?: string;
}

export const ProfileMenu = ({
    user,
    theme,
    onToggleTheme,
    onLogin,
    onLogout,
    avatarSrc = DEFAULT_AVATAR,
}: ProfileMenuProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleOutsideClick = (event: globalThis.MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
        };
    }, []);

    const handleOpen = (event: MouseEvent) => {
        event.preventDefault();
        setIsMenuOpen((open) => !open);
    };

    const handleLogout = async () => {
        await onLogout?.();
        setIsMenuOpen(false);
    };

    const handleLogin = () => {
        onLogin?.();
        setIsMenuOpen(false);
    };

    return (
        <div ref={containerRef} style={styles.container}>
            <img data-testid="profile-trigger" src={avatarSrc} onClick={handleOpen} style={styles.avatar} />

            <div data-testid="profile-menu" style={{ ...styles.menu, ...(isMenuOpen ? styles.menuOpen : styles.menuClosed) }}>
                <h2 data-testid="profile-menu-heading" style={styles.menuHeader}>
                    {user ? `Hey ${user.username}` : 'Not Signed In'}
                </h2>

                {user && (
                    <div style={styles.menuItems}>
                        <button data-testid="profile-notifications" style={styles.menuItem}>
                            Notifications
                        </button>
                        <button data-testid="profile-settings" style={styles.menuItem}>
                            Account Settings
                        </button>
                        <button data-testid="profile-theme-toggle" style={styles.menuItem} onClick={onToggleTheme}>
                            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                        </button>
                    </div>
                )}

                <div style={styles.buttonContainer}>
                    {user ? (
                        <button data-testid="profile-logout" style={styles.authButton} onClick={handleLogout}>
                            Logout
                        </button>
                    ) : (
                        <button data-testid="profile-login" style={styles.authButton} onClick={handleLogin}>
                            Login
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const styles: Record<string, CSSProperties> = {
    container: {
        position: 'relative',
        display: 'inline-block',
        fontFamily: 'system-ui, sans-serif',
    },
    avatar: {
        display: 'block',
        width: 40,
        height: 40,
        borderRadius: '50%',
        cursor: 'pointer',
    },
    menu: {
        position: 'absolute',
        top: 48,
        right: 0,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        width: 220,
        padding: 16,
        background: '#ffffff',
        color: '#1f1f1f',
        border: '1px solid #e0e0e0',
        borderRadius: 8,
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
    menuOpen: { opacity: 1 },
    menuClosed: { opacity: 0, pointerEvents: 'none' },
    menuHeader: { margin: 0, fontSize: 16 },
    menuItems: { display: 'flex', flexDirection: 'column', gap: 4 },
    menuItem: {
        padding: '8px 10px',
        textAlign: 'left',
        fontSize: 14,
        color: '#9aa0a6',
        background: 'none',
        border: 'none',
        borderRadius: 6,
        cursor: 'pointer',
    },
    buttonContainer: { display: 'flex' },
    authButton: {
        flex: 1,
        padding: '8px 12px',
        fontSize: 14,
        color: '#ffffff',
        background: '#1557b0',
        border: 'none',
        borderRadius: 6,
        cursor: 'pointer',
    },
};
