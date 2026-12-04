import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';

export interface LoginFormValues {
    email: string;
    password: string;
    remember: boolean;
}

export interface LoginFormProps {
    onSubmit?: (values: LoginFormValues) => void;
}

type FieldErrors = Partial<Record<'email' | 'password', string>>;

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const LoginForm = ({ onSubmit }: LoginFormProps) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});

    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);
    const focusFirstError = useRef(false);

    const id = useId();
    const emailId = `${id}-email`;
    const emailErrorId = `${id}-email-error`;
    const passwordId = `${id}-password`;
    const passwordErrorId = `${id}-password-error`;
    const rememberId = `${id}-remember`;

    // Focus moves after the errors render, so the field is announced with its error message.
    useEffect(() => {
        if (!focusFirstError.current) {
            return;
        }
        focusFirstError.current = false;

        if (errors.email) {
            emailRef.current?.focus();
        } else if (errors.password) {
            passwordRef.current?.focus();
        }
    }, [errors]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const nextErrors: FieldErrors = {};
        if (!email) {
            nextErrors.email = 'Enter your email';
        } else if (!EMAIL_PATTERN.test(email)) {
            nextErrors.email = 'Enter a valid email';
        }
        if (!password) {
            nextErrors.password = 'Enter your password';
        }

        focusFirstError.current = true;
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length === 0) {
            onSubmit?.({ email, password, remember });
        }
    };

    return (
        <form onSubmit={handleSubmit} style={styles.form}>
            <h2 style={styles.heading}>Sign in</h2>

            <div style={styles.field}>
                <label htmlFor={emailId} style={styles.label}>
                    Email
                </label>
                <input
                    ref={emailRef}
                    id={emailId}
                    data-testid="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? emailErrorId : undefined}
                    style={{ ...styles.input, ...(errors.email ? styles.inputError : null) }}
                />
                {errors.email && (
                    <div id={emailErrorId} data-testid="login-email-error" style={styles.error}>
                        {errors.email}
                    </div>
                )}
            </div>

            <div style={styles.field}>
                <label htmlFor={passwordId} style={styles.label}>
                    Password
                </label>
                <div style={styles.passwordRow}>
                    <input
                        ref={passwordRef}
                        id={passwordId}
                        data-testid="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-invalid={errors.password ? true : undefined}
                        aria-describedby={errors.password ? passwordErrorId : undefined}
                        style={{
                            ...styles.input,
                            ...styles.passwordInput,
                            ...(errors.password ? styles.inputError : null),
                        }}
                    />
                    <button
                        type="button"
                        data-testid="login-password-toggle"
                        aria-label="Show password"
                        aria-pressed={showPassword}
                        aria-controls={passwordId}
                        onClick={() => setShowPassword((visible) => !visible)}
                        style={styles.toggle}
                    >
                        <svg
                            aria-hidden="true"
                            focusable="false"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                    </button>
                </div>
                {errors.password && (
                    <div id={passwordErrorId} data-testid="login-password-error" style={styles.error}>
                        {errors.password}
                    </div>
                )}
            </div>

            <div style={styles.row}>
                <label style={styles.checkboxGroup} htmlFor={rememberId}>
                    <input
                        data-testid="login-remember"
                        type="checkbox"
                        id={rememberId}
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                    />
                    Remember me
                </label>
                <a href="#forgot-password" style={styles.link}>
                    Forgot password?
                </a>
            </div>

            <button data-testid="login-submit" type="submit" style={styles.submit}>
                Sign in
            </button>
        </form>
        <div id="forgot-password" style={{ visibility: 'hidden' }}>Forgot Password</div>
    );
};

const styles: Record<string, CSSProperties> = {
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        width: 320,
        padding: 24,
        background: '#ffffff',
        color: '#1f1f1f',
        fontFamily: 'system-ui, sans-serif',
        border: '1px solid #e0e0e0',
        borderRadius: 8,
    },
    heading: { margin: 0, fontSize: 22 },
    field: { display: 'flex', flexDirection: 'column', gap: 4 },
    label: { fontSize: 14, fontWeight: 500 },
    input: {
        padding: '10px 12px',
        fontSize: 15,
        border: '1px solid #767676',
        borderRadius: 6,
    },
    inputError: { borderColor: '#c5221f' },
    passwordRow: { position: 'relative', display: 'flex' },
    passwordInput: { flex: 1, paddingRight: 44 },
    toggle: {
        position: 'absolute',
        right: 6,
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        padding: 4,
        color: '#5f6368',
        background: 'none',
        border: 'none',
        borderRadius: 4,
        cursor: 'pointer',
    },
    error: { color: '#c5221f', fontSize: 13 },
    row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 },
    checkboxGroup: { display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' },
    link: { color: '#1557b0', fontSize: 14 },
    submit: {
        padding: '10px 12px',
        fontSize: 15,
        color: '#ffffff',
        background: '#1557b0',
        border: 'none',
        borderRadius: 6,
        cursor: 'pointer',
    },
};
