import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';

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
    avatarSrc = '/src/assets/profile_image.webp',
}: ProfileMenuProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuId = useId();

    useEffect(() => {
        if (!isMenuOpen) {
            return;
        }

        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsMenuOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMenuOpen]);

    const closeMenu = () => {
        setIsMenuOpen(false);
        triggerRef.current?.focus();
    };

    const handleLogout = async () => {
        await onLogout?.();
        closeMenu();
    };

    const handleLogin = () => {
        onLogin?.();
        closeMenu();
    };

    return (
        <div ref={containerRef} style={styles.container}>
            <button
                ref={triggerRef}
                type="button"
                data-testid="profile-trigger"
                aria-label="Account menu"
                aria-expanded={isMenuOpen}
                aria-controls={menuId}
                onClick={() => setIsMenuOpen((open) => !open)}
                style={styles.trigger}
            >
                <img src={avatarSrc} alt="" style={styles.avatar} />
            </button>

            <div
                id={menuId}
                data-testid="profile-menu"
                role="menu"
                style={{ ...styles.menu, display: isMenuOpen ? 'flex' : 'none' }}
            >
                <h2 data-testid="profile-menu-heading" style={styles.menuHeader}>
                    {user ? `Hey ${user.username}` : 'Not Signed In'}
                </h2>

                {user && (
                    <div style={styles.menuItems}>
                        <button
                            type="button"
                            data-testid="profile-notifications"
                            role="menuitem"
                            aria-label="Notifications"
                            style={styles.menuItem}
                        >
                            Notifications
                        </button>
                        <button
                            type="button"
                            data-testid="profile-settings"
                            role="menuitem"
                            aria-label="Account Settings"
                            style={styles.menuItem}
                        >
                            Account Settings
                        </button>
                        <button
                            type="button"
                            data-testid="profile-theme-toggle"
                            role="menuitem"
                            aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                            style={styles.menuItem}
                            onClick={onToggleTheme}
                        >
                            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                        </button>
                    </div>
                )}

                <div style={styles.buttonContainer}>
                    {user ? (
                        <button
                            type="button"
                            data-testid="profile-logout"
                            role="menuitem"
                            aria-label="Logout"
                            style={styles.authButton}
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    ) : (
                        <button
                            type="button"
                            data-testid="profile-login"
                            role="menuitem"
                            aria-label="Login"
                            style={styles.authButton}
                            onClick={handleLogin}
                        >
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
    trigger: {
        display: 'block',
        padding: 0,
        background: 'none',
        border: 'none',
        borderRadius: '50%',
        cursor: 'pointer',
    },
    avatar: {
        display: 'block',
        width: 40,
        height: 40,
        borderRadius: '50%',
    },
    menu: {
        position: 'absolute',
        top: 48,
        right: 0,
        zIndex: 10,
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
    menuHeader: { margin: 0, fontSize: 16 },
    menuItems: { display: 'flex', flexDirection: 'column', gap: 4 },
    menuItem: {
        padding: '8px 10px',
        textAlign: 'left',
        fontSize: 14,
        color: '#1f1f1f',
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
