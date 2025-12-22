import React from 'react';
import { FaPlus } from 'react-icons/fa';
import { Button } from './ui';
import NodeItem, { type Node } from './NodeItem';

interface NodeListProps {
    nodes: Node[];
    onAddNode: () => void;
    onNodeClick: (id: number) => void;
}

const ClientNodeList: React.FC<NodeListProps> = ({ nodes, onAddNode, onNodeClick }) => {
    return (
        <div style={{ marginTop: 'var(--spacing-4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-3)' }}>
                <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
                    Komputery ({nodes.length})
                </h3>
                <Button
                    variant="success"
                    size="sm"
                    onClick={onAddNode}
                    style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}
                >
                    <FaPlus size={12} /> Dodaj
                </Button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                {nodes.map((node) => (
                    <NodeItem
                        key={node.id}
                        node={node}
                        onClick={() => onNodeClick(node.id)}
                    />
                ))}
                {nodes.length === 0 && (
                    <div style={{
                        textAlign: 'center',
                        padding: 'var(--spacing-6)',
                        backgroundColor: 'var(--color-background-tertiary)',
                        borderRadius: 'var(--border-radius-md)',
                        color: 'var(--color-text-secondary)'
                    }}>
                        Brak komputerów podłączonych do tego klienta.
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClientNodeList;
