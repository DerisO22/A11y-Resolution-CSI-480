import { useId, useState, type CSSProperties } from 'react';

export type FileNode =
    | { type: 'file'; name: string; path: string }
    | { type: 'folder'; name: string; path: string; children: FileNode[] };

export interface FileTreeProps {
    nodes?: FileNode[];
    defaultSelected?: string;
    onSelect?: (path: string) => void;
}

const SAMPLE_FILES: FileNode[] = [
    {
        type: 'folder',
        name: 'app',
        path: 'app',
        children: [
            { type: 'file', name: 'layout.tsx', path: 'app/layout.tsx' },
            { type: 'file', name: 'page.tsx', path: 'app/page.tsx' },
        ],
    },
    {
        type: 'folder',
        name: 'components',
        path: 'components',
        children: [
            {
                type: 'folder',
                name: 'ui',
                path: 'components/ui',
                children: [{ type: 'file', name: 'button.tsx', path: 'components/ui/button.tsx' }],
            },
            { type: 'file', name: 'login-form.tsx', path: 'components/login-form.tsx' },
        ],
    },
];

const ChevronIcon = ({ open }: { open: boolean }) => {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ ...styles.icon, transform: open ? 'rotate(90deg)' : undefined }}
        >
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
};

const FolderIcon = () => {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={styles.icon}
        >
            <path d="M3 6h6l2 2h10v11H3z" />
        </svg>
    );
};

const FileIcon = () => {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={styles.icon}
        >
            <path d="M6 2h8l4 4v16H6z" />
        </svg>
    );
};

interface FileTreeNodeProps {
    node: FileNode;
    selected: string;
    onSelect: (path: string) => void;
}

const FileTreeNode = ({ node, selected, onSelect }: FileTreeNodeProps) => {
    const [open, setOpen] = useState(true);
    const groupId = useId();

    if (node.type === 'folder') {
        return (
            <div>
                <button
                    type="button"
                    data-testid={`tree-folder-${node.path}`}
                    aria-expanded={open}
                    aria-controls={groupId}
                    onClick={() => setOpen((isOpen) => !isOpen)}
                    style={styles.row}
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setOpen((isOpen) => !isOpen);
                        }
                    }}
                >
                    <ChevronIcon open={open} />
                    <FolderIcon />
                    {node.name}
                </button>
                <div
                    id={groupId}
                    style={{ ...styles.children, display: open ? 'flex' : 'none' }}
                    aria-label={`Contents of ${node.name}`}
                >
                    {node.children.map((child) => {
                        return <FileTreeNode key={child.path} node={child} selected={selected} onSelect={onSelect} />;
                    })}
                </div>
            </div>
        );
    }

    const isSelected = selected === node.path;

    return (
        <button
            type="button"
            data-testid={`tree-file-${node.path}`}
            aria-current={isSelected ? 'true' : undefined}
            onClick={() => onSelect(node.path)}
            style={{ ...styles.row, ...(isSelected ? styles.rowSelected : null) }}
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(node.path);
                }
            }}
        >
            <FileIcon />
            {node.name}
        </button>
    );
};

export const FileTree = ({
    nodes = SAMPLE_FILES,
    defaultSelected = 'components/ui/button.tsx',
    onSelect,
}: FileTreeProps) => {
    const [selected, setSelected] = useState(defaultSelected);

    const handleSelect = (path: string) => {
        setSelected(path);
        onSelect?.(path);
    };

    return (
        <div data-testid="file-tree" style={styles.tree}>
            {nodes.map((node) => {
                return <FileTreeNode key={node.path} node={node} selected={selected} onSelect={handleSelect} />;
            })}
        </div>
    );
};

const styles: Record<string, CSSProperties> = {
    tree: {
        display: 'flex',
        flexDirection: 'column',
        width: 280,
        padding: '24px 0',
        background: '#ffffff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 14,
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        width: '100%',
        height: 32,
        padding: '0 10px',
        border: 'none',
        borderRadius: 6,
        background: 'transparent',
        color: '#18181b',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
    },
    rowSelected: { background: '#f4f4f5', fontWeight: 600 },
    icon: { flexShrink: 0 },
    children: { flexDirection: 'column', marginLeft: 16 },
};
